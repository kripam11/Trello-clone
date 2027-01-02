import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { SectionSchema } from "@repo/zod/zodd";

const sectionRouter = Router();

sectionRouter.post("/section/:boardId",auth,async (req,res)=>{
    const boardId = Number(req.params.boardId);
    const parsedData = SectionSchema.safeParse(req.body);

    if(!parsedData.success){
        return res.status(402).json({
            message : "Invalid inputs"
        })
    }
    const board = await prisma.boards.findUnique({
        where: { id: boardId }
    });
    
    if (!board) {
        return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.membership.findFirst({
        where: {
            orgId: board.orgId,
            userId: req.userId
        }
    });

    if (!membership) {
        return res.status(403).json({ message: "Not authorized" });
    }
     const section = await prisma.section.create({
        data: {
            title: parsedData.data.title,
            boardId
        }
    });

    return res.status(200).json({
        message: "Section created successfully",
        data: section
    });
})

sectionRouter.put("/section/:sectionId",auth, async (req,res)=>{
    const sectionId = Number(req.params.sectionId);
    const parsedData = SectionSchema.safeParse(req.body);

    if(!parsedData.success){
        return res.status(400).json({ message: "Invalid section data" });
    }

    const section = await prisma.section.findUnique({
        where: { id: sectionId }
    });
    if (!section) {
        return res.status(404).json({ message: "Section not found" });
    }
    const board = await prisma.boards.findUnique({
        where: { id: section.boardId }
    });

    const membership = await prisma.membership.findFirst({
        where : {
            orgId : board?.orgId,
            userId : req.userId
        }
    })
    if (!membership) {
        return res.status(403).json({ message: "Not authorized" });
    }

    const updated_section = await prisma.section.update({
        where : {id : sectionId},
        data : {
            title : parsedData.data.title,
            boardId : board?.id
        }
    })
    return res.status(200).json({
        message: "Section updated successfully",
        data: updated_section
    });
})

sectionRouter.get("/section/board/:boardId",auth,async (req,res)=>{
    const boardId = Number(req.params.boardId);

    const board = await prisma.boards.findUnique({
        where: { id: boardId }
    });

    if (!board) {
        return res.status(404).json({ message: "Board not found" });
    }

    const membership = await prisma.membership.findFirst({
        where: {
            orgId: board.orgId,
            userId: req.userId
        }
    });

    if (!membership) {
        return res.status(403).json({ message: "Not authorized" });
    }
    const section = await prisma.section.findMany({
        where : {boardId},
        orderBy: { id: "asc" }
    })
    return res.status(200).json({ data: section });
})

sectionRouter.delete("/section/:sectionId",auth,async (req,res)=>{
    const sectionId = Number(req.params.sectionId);
    const section = await prisma.section.findUnique({
        where : {id : sectionId}
    })

    if(!section){
        return res.status(401).json({
            message : "Section not found"
        })
    }
    const board = await prisma.boards.findUnique({
        where: { id: section.boardId }
    });

    const membership = await prisma.membership.findFirst({
        where: {
            orgId: board?.orgId,
            userId: req.userId
        }
    });
    if (!membership) {
        return res.status(403).json({ message: "Not authorized" });
    }
    await prisma.section.delete({
        where: { id: sectionId }
    });

    return res.status(200).json({
        message: "Section deleted successfully"
    });

})

export default sectionRouter;