import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { IssueSchema } from "@repo/zod/zodd";

const issueRouter = Router();


issueRouter.post("/issue/:sectionId",auth,async (req,res)=>{
    const userId = req.userId;
    const sectionId = Number(req.params.sectionId);
    const parsedData = await IssueSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "Invalid inputs"
        })
    }

    const section = await prisma.section.findFirst({
        where : {
            id:sectionId
        }
    })
    if(!section){
        res.status(404).json({
            message : "Section not found"
        })
    }
    const boardId = section?.boardId;

    const issue = await prisma.issues.create({
        data : {
            boardId,
            title : parsedData.data.title,
            description : parsedData.data.description
        }
    })
    return res.status(200).json({
        message : "Issue created successfully",
        data : issue
    })
})

issueRouter.get("/issue/section/:sectionId",auth , async(req,res)=>{
    const sectionId = Number(req.params.sectionId);
    const userId = req.userId;

    const section = await prisma.section.findUnique({
        where : {
            id : sectionId
        },
        select : {
            boardId : true
        }
    })

    if(!section){
        return res.status(404).json({
            message : "Section not found"
        })
    }

    const issues = await prisma.issues.findMany({
        where : {
            sectionId,
            boardId : section.boardId
        },
         orderBy: { position: "asc" }
    })
    return res.status(200).json({
        data : issues
    })
})

issueRouter.put("/issue/:issueId",auth,async (req,res)=>{
    const issueId = Number(req.params.issueId);
    const parsedData = await IssueSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(402).json({
            message : "invalid inputs"
        })
    }
    const existing_issue = await prisma.issues.findUnique({
        where : {
            id : issueId
        }
    })
    if(!existing_issue){
        return res.status(403).json({
            message : "No existing issue found"
        })
    }
    const issue = await prisma.issues.update({
        where : {
            id : issueId
        },
        data : {
            title : parsedData.data.title,
            description : parsedData.data.description
        }
    })
    return res.status(200).json({
        message : "Issue updated successfully",
        data : issue
    })
})

issueRouter.get("/issue/:issueId",auth,async (req,res)=>{
    const issueId = Number(req.params.issueId);

    const issue = await prisma.issues.findUnique({
        where : {
            id : issueId
        }
    })
    if(!issue){
        return res.status(402).json({
            message : "Issue not found"
        })
    }
    return res.status(200).json({
        data : issue
    })
})

issueRouter.put("/issue/move/:issueId/:sectionId",auth, async (req,res)=>{
    const issueId = Number(req.params.issueId);
    const sectionId = Number(req.params.sectionId);

    const issue = await prisma.issues.findUnique({
        where : {
            id : issueId
        }
    })
    if(!issue){
        return res.status(402).json({
            message : "Issue not found"
        })
    }

    const section = await prisma.section.findUnique({
        where : {id : sectionId}
    })
    if(!section) {
        return res.status(403).json({
            message : "Section not found"
        })
    }
    if (issue.boardId !== section.boardId) {
        return res.status(400).json({
            message: "Cannot move issue to another board"
        });
    }
    const lastIssue = await prisma.issues.findFirst({
    where: { sectionId },
    orderBy: { position: "desc" }
});

    const updated_issue = await prisma.issues.update({
        where : {id : issueId},
        data : {
            sectionId,
            position: lastIssue ? lastIssue.position + 1 : 0

        }
    })
     return res.status(200).json({
        message: "Issue moved successfully",
        data: updated_issue
    });

})

issueRouter.delete("/issue/:issueId",async (req,res)=>{
    const issueId = Number(req.params.issueId);
    const issue = await prisma.issues.findUnique({
        where : {id : issueId}
    })
    if (!issue) {
        return res.status(404).json({ message: "Issue not found" });
    }
    await prisma.issues.delete({
        where: { id: issueId }
    });

    return res.status(200).json({
        message: "Issue deleted successfully"
    });
})

export default issueRouter;