
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(import.meta.dirname, "../../packages/db/.env"),
  override: true,
});

const { prisma } = await import("db");

import { WebSocket, WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 3002 });

const clientBoards = new Map<WebSocket, number>();
function broadcast(boardId: number, message: object) {
  wss.clients.forEach((client) => {
    if (
      client.readyState === WebSocket.OPEN &&
      clientBoards.get(client) === boardId
    ) {
      client.send(JSON.stringify(message));
    }
  });
}

wss.on("connection",(socket)=>{
    socket.on("message", async (data)=>{
       try{
         const parsedData = JSON.parse(data.toString());
        if(parsedData.type === "board_subscribe"){
            const boardId = Number( parsedData.boardId);
            if (!Number.isInteger(boardId) || boardId <= 0) {
          throw new Error("Invalid board ID");
        }
        console.log("Requested board:", boardId);
        const board = await prisma.boards.findUnique({
            where : {
                id : boardId
            }
        })
        
        if(!board){
            socket.close();
            return;
        }
        clientBoards.set(socket, boardId);
        console.log("Subscribed board:", clientBoards.get(socket));
        const sections = await prisma.section.findMany({
            where : {
                boardId : boardId
            },
            orderBy : { position : "asc"}
        })

        const issues = await prisma.issues.findMany({
            where : {boardId},
            orderBy : {position : "asc"}
        })
         clientBoards.set(socket, boardId);
         socket.send(JSON.stringify({
            type : "initial_state",
            issues,
            sections
         }))
        }

        if(parsedData.type === "section_added"){
            const boardId = Number(parsedData.boardId);
            const title = typeof parsedData.title === "string" ? parsedData.title.trim(): "";
            if (!Number.isInteger(boardId) || boardId <= 0) {
          throw new Error("Invalid board ID");
        }
        if (!title) {
          throw new Error("Section title is required");
        }
         if (clientBoards.get(socket) !== boardId) {
          throw new Error("Not subscribed to this board");
        }
        const lastSection = await prisma.section.findFirst({
            where : {boardId},
            orderBy : {position : "desc"}
        })
        const newSection = await prisma.section.create({
          data: {
            title,
            boardId,
            position: (lastSection?.position ?? -1) + 1,
          },
        });
         broadcast(boardId, {
          type: "section_added",
          section: newSection,
        });
        }

        if(parsedData.type === "issue_added"){
            const boardId = Number(parsedData.boardId);
        const sectionId = Number(parsedData.sectionId);
        const title = typeof parsedData.title === "string" ? parsedData.title.trim(): "";
         if (clientBoards.get(socket) !== boardId) {
          throw new Error("Not subscribed to this board");
        }

        if (!title) {
          throw new Error("Issue title is required");
        }
        const section = await prisma.section.findFirst({
          where: {
            id: sectionId,
            boardId,
          },
        });

        if (!section) {
          throw new Error("Section not found");
        }
        const lastIssue = await prisma.issues.findFirst({
          where: {
            boardId,
            sectionId,
          },
          orderBy: { position: "desc" },
        });
                const newIssue = await prisma.issues.create({
          data: {
            title,
            description: "",
            boardId,
            sectionId,
            position: (lastIssue?.position ?? -1) + 1,
          },
        });

        broadcast(boardId, {
          type: "issue_added",
          issue: newIssue,
        });

        }
        if(parsedData.type === "delete_issue"){
             const issueId = Number(parsedData.issueId);

        if (!Number.isInteger(issueId) || issueId <= 0) {
          throw new Error("Invalid issue ID");
        }
        const issue = await prisma.issues.findUnique({
          where: { id: issueId },
        });
        if (!issue) {
          throw new Error("Issue not found");
        }
        const boardId = issue.boardId;
        if (clientBoards.get(socket) !== boardId) {
          throw new Error("Not subscribed to this board");
        }
         await prisma.issues.delete({
          where: { id: issueId },
        });
        broadcast(boardId, {
          type: "delete_issue",
          issueId,
        });

        }

        if(parsedData.type === "move_issue"){
          const issueId = Number(parsedData.issueId);
          const direction = parsedData.direction;
          if (!Number.isInteger(issueId) || issueId <= 0) {
  throw new Error("Invalid issue ID");
}

if (direction !== "left" && direction !== "right") {
  throw new Error("Invalid direction");
}
          const issue = await prisma.issues.findUnique({
            where : {id : issueId}
          })
          if(!issue) throw new Error('Issue not found');

          const boardId = issue.boardId;
          if(clientBoards.get(socket)!==boardId) throw new Error('Not subscribed to board');
          if (issue.sectionId === null) throw new Error("Issue has no section");
          const current_section = await prisma.section.findUnique({
            where : {id : issue.sectionId}
          })
          if (!current_section) throw new Error("Current section not found");
          const target_section = await prisma.section.findFirst({
            where : {boardId, position : direction === "right" ? {gt :current_section.position} : {lt : current_section.position}},
            orderBy : {position : direction === "right" ? "asc" : "desc"}
          })

          const updated_issue = await prisma.$transaction(async (tx)=>{
            const source_issue = await tx.issues.findMany({
              where : {
                boardId,
                sectionId : current_section.id,
                id : {not : issueId}
              },
              orderBy : {position : "asc"}
            })
            const target_issues = await tx.issues.findMany({
              where : {
                boardId,
                sectionId : target_section.id
              },
              orderBy : {position : "asc"}
            })

            for(let i=0;i<source_issue.length;i++){
              await tx.issues.update({
                where : {id : source_issue[i].id},
                data : { position : i}
              })
            }
            return await tx.issues.update({
              where : {id : issueId},
              data : {
                sectionId : target_section.id,
                position : target_issues.length
              }
            })
          })

          wss.clients.forEach((client)=>{
            if(client.readyState ===WebSocket.OPEN && clientBoards.get(client) === boardId){
              client.send(JSON.stringify({
                type : "issue_updated",
                issue : updated_issue
              }))
            }
          })
        }
       }
       catch(err){
        console.log("Error occured : ",err);
        if(socket.readyState === WebSocket.OPEN){
            socket.send(JSON.stringify({
                type : "error",
                message : err instanceof Error ? err.message : "Something went wrong"
            }))
        }
       }
       socket.on("close",()=>{
        clientBoards.delete(socket);
        console.log("Client disconnected")
       })
    })
})