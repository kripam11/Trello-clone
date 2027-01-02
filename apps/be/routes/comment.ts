
import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { CommentsSchema } from "@repo/zod/zodd";

const commRouter = Router();

commRouter.post("/comment/:issueId",auth,async (req,res)=>{
    const issueId = Number(req.params.issueId);
    const parsedData = await CommentsSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(401).json({
            message : "Invalid inputs"
        })
    }

    const issue = await prisma.issues.findUnique({
        where : {
            id : issueId
        }
    })
    if(!issue){
        return res.status(402).json({
            message : "Issue doesnot exist"
        })
    }

    const comment = await prisma.comments.create({
        data : {
            issueId,
            connID : req.userId,
            content : parsedData.data.content
        }
    })
    return res.status(200).json({
        message : "Comment created successfully"
    })
})

commRouter.put("/comment/:commentId",auth,async (req,res)=>{
    const commentId = Number(req.params.commentId);
    const parsedData = CommentsSchema.safeParse(req.body);

    if(!parsedData.success){
        return res.status(400).json({
            message : "Invalid inputs"
        })
    }

    const existing_comm = await prisma.comments.findUnique({
        where : {id : commentId}
    })
    if(!existing_comm){
         return res.status(401).json({
        message : "Comment not found"
    })
    }
    if (existing_comm.userId !== req.userId) {
        return res.status(403).json({ message: "Not authorized" });
    }
    const updated_comm = await prisma.comments.update({
        where : {id : commentId},
        data : parsedData.data
    })
    return res.status(200).json({
        message : "Comment updated successfully",
        data : updated_comm
    })

})

commRouter.get("/comment/:issueId",auth , async (req,res)=>{
    const issueId = Number(req.params.issueId);
    const issue = await prisma.issues.findUnique({
        where : {id : issueId}
    })
    if (!issue) {
        return res.status(404).json({ message: "Issue not found" });
    }
    const comment = await prisma.comments.findMany({
        where : {issueId}
    })
    return res.status(200).json({ data: comment });
})

commRouter.delete("/comment/:commentId",auth,async (req,res)=>{
    const commentId = Number(req.params.commentId);
    const comment = await prisma.comments.findUnique({
        where : {id : commentId}
    })
    if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
    }
    if (comment.userId !== req.userId) {
        return res.status(403).json({ message: "Not authorized" });
    }

    await prisma.comments.delete({
        where : {id : commentId}
    })
    return res.status(200).json({
        message : "Comment deleted successfully"
    })
})
export default commRouter;
