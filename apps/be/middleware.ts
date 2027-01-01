import type { NextFunction,Request,Response } from "express";
import jwt from "jsonwebtoken";
// import { JWT_SECRET } from "secret/jwtt";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(import.meta.dirname, "../../packages/secret/.env"),
});

const { JWT_SECRET } = await import("secret");

export function auth(req:Request,res:Response, next:NextFunction){
    const token = req.headers.authorization?.split(" ")[1];
    if(!token){
        return res.status(401).json({
            message : "Sign in first"
        })
    }
    try{
        const decodedInfo = jwt.verify(token,JWT_SECRET);
        if (typeof decodedInfo === "string" || !decodedInfo.userId) {
            return res.status(401).json({
                message: "Invalid token"
            });
        }
         req.userId = decodedInfo.userId as string;
         next();

    }
    catch(err){
        return res.status(401).json({
            message : "Error occured"
        })
    }
}