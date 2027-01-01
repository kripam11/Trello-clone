import express from "express";
import {prisma} from "db";
import {SigninSchema, SignupSchema,OrgSchema,SectionSchema,BoardSchema,IssueMappingSchema,IssueSchema,MembershipSchema,PendingMembershipSchema,CommentsSchema} from "@repo/zod/zodd";
import jwt from "jsonwebtoken"
import { auth } from "./middleware";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(import.meta.dirname, "../../packages/secret/.env"),
});

const { JWT_SECRET } = await import("secret");

const app = express();
app.use(express.json());

const saltRounds = 5;
app.post("/signup", async (req,res)=>{
    const parsedData = SignupSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "invalid input"
        })
    }
    const existing_user = await prisma.user.findUnique({
        where : {username : parsedData.data.username}
    });
    if(existing_user){
        return res.status(402).json({
            message : "User already exists"
        })
    }
    const hashed_pass = await bcrypt.hash(parsedData.data.password,saltRounds);

    const user = await prisma.user.create({
        data : {
            username : parsedData.data.username,
            password : hashed_pass
        }
    })
    return res.status(200).json({
        message : "Signup Successfull"
    })
})

app.post("/signin",async (req,res)=>{
    const parsedData = await SigninSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "invalid input"
        })
    }

    const existing_user = await prisma.user.findUnique({
        where : {username : parsedData.data.username}
    });
    if(!existing_user){
        return res.status(402).json({
            message : "Signup first"
        })
    }

    const match_pass = await bcrypt.compare(parsedData.data.password,existing_user.password);
    if(!match_pass){
        return res.status(401).json({
            message : "Pass didn't match"
        })
    }

    const token = jwt.sign({userId:existing_user.id },JWT_SECRET);
    return res.status(200).json({
        message : "Signin Successfull",
        token
    })
})

app.get("/session",auth , async(req,res)=>{
    try{
        const user = await prisma.user.findUnique({
            where : {id:req.userId},
            select: { id: true, username: true },
        })
        if(!user){
            res.status(404).json({
                message : "User not found"
            })
        }
        return res.status(200).json({ user });
    }
    catch(err){
          return res.status(500).json({ message: "Could not get session" });
    }
    
})

app.post("/organization_create",auth, async (req,res)=>{
    const parsedData = await OrgSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "Incorrect Inputs"
        })
    }
    try{
        const org = await prisma.org.create({
            data : {
                name : parsedData.data.name,
                description : parsedData.data.description
            }
        })
        await prisma.membership.create({
            data : {
                userId : req.userId,
                orgId : org.id,
                role : "admin"
            }
        })
        return res.status(200).json({
            message : "Organization created successfully",
            data : org
        })
    }
    catch(err){
        res.status(500).json({
            message : "Could not create Organization"
        })
    }
})

app.put("/organization/:orgId",auth, async (req,res)=>{
    const parsedData = await OrgSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "Incorrect inputs added"
        })
    }
    const orgId = Number(req.params.orgId);
    if(!orgId){
        return res.status(500).json({
            message : "Enter Organization id"
        })
    }
    const userId = req.userId;
    const org = await prisma.membership.findFirst({
        where : {
            orgId : orgId,
            userId : userId,
            role : "admin"
        }
    })
    if(!org || isNaN(orgId)){
        return res.status(402).json({
            message : "Not existed with role as admin"
        })
    }
    const org_update = await prisma.org.update({
        where : {
            id : orgId
        }, data : {
            name : parsedData.data.name,
            description : parsedData.data.description
        }
    })
    return res.status(200).json({
        message : "Organization updated successfully"
    })

})
app.get("/organization",auth,async (req,res)=>{
    try {
        const org = await prisma.org.findMany({
            where : {
                membership : {
                    some: { userId: req.userId },
                },
            },
            include: { membership: true },
        })
        return res.status(200).json(org)
    }
    catch(err){
        res.status(500).json({
            message : "Could not get Organizations"
        })
    }
})

app.delete("/organization",auth,async (req,res)=>{
    const orgId = Number(req.body.orgId);
     if (!Number.isInteger(orgId) || orgId <= 0) {
    return res.status(400).json({ message: "Invalid orgId" });
  }
  try {
    const membership = await prisma.membership.findFirst({
      where: { orgId, userId: req.userId, role: "ADMIN" },
    });

    if (!membership) {
      return res.status(403).json({ message: "Only an organization admin can delete it" });
    }

    await prisma.org.delete({ where: { id: orgId } });

    return res.json({ message: "Organization deleted" });
}
catch {
    return res.status(500).json({
      message: "Could not delete organization. It may still contain related records.",
    });
  }
})

// export function sum(a:Number, b:Number){
//     return a+b;
// }
app.listen(3000);