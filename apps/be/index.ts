import express from "express";
import {prisma} from "db";
import {SigninSchema,memberInviteSchema, SignupSchema,OrgSchema,SectionSchema,BoardSchema,IssueMappingSchema,IssueSchema,MembershipSchema,PendingMembershipSchema,CommentsSchema} from "@repo/zod/zodd";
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
      where: { orgId, userId: req.userId, role: "admin" },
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

app.get("/boards", auth,async (req,res)=>{
    const userId = req.userId;
    const orgId = Number(req.query.orgId);
    if(!orgId || isNan(orgId)){
        return res.status(400).json({
            message : "Org id not provided"
        })
    }

    const membership = await prisma.membership.findFirst({
        where : {
            userId,
            orgId
        }
    })
    if(!membership){
        return res.status(403).json({
            message : "Not found"
        })
    }

    const board = await prisma.boards.findMany({
        where : {
            orgId : orgId
        }
    })
    return res.status(200).json({
        data : board
    })

})

app.post("/boards/create",auth, async (req,res)=>{
    const parsedData = await BoardSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(402).json({
            message : "Invalid inputs"
        })
    }
    const orgId = parsedData.data.orgId;
    const title = parsedData.data.title;
    const userId = req.userId;
    const membership = await prisma.membership.findFirst({
        where : {
            orgId,
            userId
        }
    })
    if(!membership){
        return res.status(403).json({
            message : "Not authorized for this organization"
        })
    }

    const board_create = await prisma.boards.create({
        data : {
            orgId,
            title
        }
    })
    return res.status(200).json({
        message : "Board created successfully",
        data : board_create
    })

})

app.post("/invite",auth, async (req,res)=>{
    const parsedData = await memberInviteSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "Invalid inputs"
        })
    }

    const userId = req.userId;
    const orgId = parsedData.data.orgId;
    const invitedUser = parsedData.data.username;

    const admin = await prisma.membership.findFirst({
        where : {
            orgId,
            userId,
            role : "admin"
        }
    })

    if (!admin) {
        return res.status(403).json({
            message: "Only admin can invite users"
        });
    }
    // Check if invited user exists
    const user = await prisma.user.findUnique({
        where: {
            username : invitedUser
        }
    });
    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }
    const invitedUserId = user.id;
    // Check existing membership
    const existingMembership = await prisma.membership.findFirst({
        where: {
            orgId,
            userId: invitedUserId
        }
    });

    if (existingMembership) {
        return res.status(409).json({
            message: "User already belongs to this organization"
        });
    }
    const invitation = await prisma.invitations.create({
        data: {
            username : invitedUser,
            orgId,
            invitedBy : invitedUserId,
            role: "member"
        }
    });

    return res.status(200).json({
        message: "User invited successfully",
        invitationId : invitation.id
    });

})

app.post("/invite/:inviteId",auth,async (req,res)=>{
    const userId = req.userId;
    const inviteId = Number(req.params.inviteId);

    if (!Number.isInteger(inviteId) || inviteId <= 0) {
        return res.status(400).json({
            message: "Invalid invitation id"
        });
    }
    const invite = await prisma.invitations.findUnique({
        where : {
            id : inviteId
        }
    })
    if(!invite){
        return res.status(404).json({
            message : "Invalid invitation id"
        })
    }

    // Check whether invitation belongs to logged-in user
    const user = await prisma.user.findUnique({
        where: {
            id: userId
        }
    });

    if (!user || user.username !== invite.username) {
        return res.status(403).json({
            message: "This invitation is not for you"
        });
    }

    // Check invitation status
    if (invite.status !== "PENDING") {
        return res.status(400).json({
            message: "Invitation is no longer pending"
        });
    }
    // Add user to organization and accept invitation
    await prisma.$transaction([
        prisma.membership.create({
            data: {
                userId,
                orgId: invite.orgId,
                role: invite.role
            }
        }),
        prisma.invitations.update({
            where: {
                id: inviteId
            },
            data: {
                status: "ACCEPTED"
            }
        })
    ]);
    return res.status(200).json({
        message: "Invitation accepted successfully"
    });

})

// export function sum(a:Number, b:Number){
//     return a+b;
// }
app.listen(3000);