import {WebSocketServer} from "ws";
import {prisma} from "db";
import jwt from "jsonwebtoken"
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(import.meta.dirname, "../../../../packages/secret/.env"),
});

const { JWT_SECRET } = await import("secret");

const ROOMS: Record<string , {user : {id:number;username : string; avatarUrl : string|null};socket:WebSocket}[] > = {}; 

const server = new WebSocketServer({port : 3003});
server.on("listening", () => {
  console.log("Listening on port 3003");
});

server.on("error", (err) => {
  console.log("Server error:", err);
});
server.on("connection",(socket,request)=>{
    // let joined_room = null;
    const query = request.url?.split("?")[1] ?? ""
    const token = new URLSearchParams(query).get("token");

    if(!token){
        socket.close(1008,"Token is missing");
        return;
    }
    let decoded : {userId : number};
    try{
        decoded = jwt.verify(token,JWT_SECRET) as {userId : number};
       
    }
    catch{
        socket.close(1008,"Invalid Token");
        return;
    }
    const userId =Number( decoded.userId);
    socket.on("message", async (data)=>{
        const parsedData = await JSON.parse(data.toString());

        if(parsedData.type === "join"){
            
            const boardId = Number(parsedData.boardId);
            if (!Number.isInteger(boardId) || boardId <= 0) {
    return;
}
            const dbUser = await prisma.user.findUnique({
                where : {id:userId},
                select : {
                    id:true,
                    username : true,
                    avatarUrl : true
                }
            })

            if(!dbUser){
                throw new Error("User not found");
            }
            // joined_room = boardId;
            if(!ROOMS[boardId]){
                ROOMS[boardId] = [];
            }

            // avoid duplicate entry
            const already_joined = ROOMS[boardId].some((e)=> e.socket === socket);
            if(already_joined) return;
            const newUser = {
                user : dbUser,
                socket,
            }
            

            // tell existing users abt new user
            for(let i=0;i<ROOMS[boardId].length;i++){
                const user = ROOMS[boardId][i];
                user.socket.send(JSON.stringify({
                    type: "join",
                    user : newUser
                }))
            }

            // send existing active user to joining user
            ROOMS[boardId].push(newUser);
            socket.send(JSON.stringify({
                type : "initial_state",
                users : ROOMS[boardId].filter(x=> x.socket!==socket).map(u=>u.user)
            }))
            

        }
    })
    socket.on("close",()=>{
        // {user1:"harkirat", user2 : "kripa"}
        // Object.keys(users)=> [user1,user2]
        //Object.values(users)=>[harkirat,kripa]
        Object.entries(ROOMS).map(([roomId,users])=>{
            const userExists = users.find(u=>u.socket==socket);
            if(userExists){
                ROOMS[roomId] = ROOMS[roomId].filter(x=>x.socket!=socket);
                users.forEach(({socket})=> socket.send(JSON.stringify({
                    type : "leave",
                    userId : userExists.user.id
                })))
            }
            if (ROOMS[roomId].length === 0) {
          delete ROOMS[roomId];
        }
        })
       
    })
})
