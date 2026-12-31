import {WebSocketServer} from "ws";
import {prisma} from "db";
import jwt from "jsonwebtoken"
import { JWT_SECRET } from "secret/jwtt";

const ROOMS: Record<string , {user : {id:number;username : string; avatarUrl : string|null};socket:WebSocket}[] > = {}; 

const server = new WebSocketServer({port : 3003});
server.on("listening", () => {
  console.log("Listening on port 3003");
});

server.on("error", (err) => {
  console.log("Server error:", err);
});
server.on("connection",(socket)=>{
    // let joined_room = null;
    socket.on("message", async (data)=>{
        const parsedData = await JSON.parse(data.toString());

        if(parsedData.type === "join"){
            
            const boardId = Number(parsedData.boardId);
            
            const token = parsedData.token;
            if(!token){
                throw new Error("Token is missing");
            }
             if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
             }
             const decoded = jwt.verify(token,process.env.JWT_SECRET) as {userId : number}
             const userId = Number(decoded.userId);
            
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
