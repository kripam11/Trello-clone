import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { OrgSchema } from "@repo/zod/zodd";

const orgRouter = Router();

orgRouter.post("/organization_create",auth, async (req,res)=>{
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

orgRouter.put("/organization/:orgId",auth, async (req,res)=>{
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
orgRouter.get("/organization",auth,async (req,res)=>{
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

orgRouter.delete("/organization",auth,async (req,res)=>{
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

export default orgRouter;
