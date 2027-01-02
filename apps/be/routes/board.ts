import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { BoardSchema } from "@repo/zod/zodd";

const boardRouter = Router();

boardRouter.get("/boards", auth,async (req,res)=>{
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

boardRouter.post("/boards/create",auth, async (req,res)=>{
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

// UPDATE board
boardRouter.put("/:boardId", auth, async (req, res) => {
    const boardId = Number(req.params.boardId);

    if (!Number.isInteger(boardId) || boardId <= 0) {
        return res.status(400).json({ message: "Invalid board ID" });
    }

    const parsedData = BoardSchema.partial().safeParse(req.body);

    if (!parsedData.success) {
        return res.status(400).json({ message: "Invalid inputs" });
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

    const updatedBoard = await prisma.boards.update({
        where: { id: boardId },
        data: parsedData.data
    });

    return res.status(200).json({
        message: "Board updated successfully",
        data: updatedBoard
    });
});


// DELETE board
boardRouter.delete("/:boardId", auth, async (req, res) => {
    const boardId = Number(req.params.boardId);

    if (!Number.isInteger(boardId) || boardId <= 0) {
        return res.status(400).json({ message: "Invalid board ID" });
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

    await prisma.boards.delete({
        where: { id: boardId }
    });

    return res.status(200).json({
        message: "Board deleted successfully"
    });
});
export default boardRouter;

