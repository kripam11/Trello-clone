import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { SigninSchema,SignupSchema } from "@repo/zod/zodd";

const authRouter = Router();

import jwt from "jsonwebtoken"

import bcrypt from "bcrypt";
import dotenv from "dotenv";
import path from "node:path";
import { existsSync } from "node:fs";

dotenv.config({
  path: path.resolve(import.meta.dirname, "../../packages/secret/.env"),
});

const { JWT_SECRET } = await import("secret");


const saltRounds = 5;
authRouter.post("/signup", async (req,res)=>{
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

authRouter.post("/signin",async (req,res)=>{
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

authRouter.get("/session",auth , async(req,res)=>{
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
export default authRouter;

