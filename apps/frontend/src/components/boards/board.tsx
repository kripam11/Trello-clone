import { APITester } from "./APITester";
import "./index.css";
import { useEffect, useState } from "react";



import logo from "./logo.svg";
import reactLogo from "./react.svg";
import {Routes,Route,BrowserRouter, useParams} from "react-router";

export function App() {
  return (
    <div className="app">
     <BrowserRouter>
     <Routes>
      <Route path = "/board/:boardId" element = {<Board/>}/>
     </Routes>
     </BrowserRouter>
    </div>
  );
}
function Board(){
  const {boardId} = useParams();
  const [users,setUsers] = useState([]);

  
  useEffect(()=>{
    const token = localStorage.getItem("token");
    if(!token){
        console.error("JWT token not found. Log in");
        return;
    }
    const ws = new WebSocket("ws://localhost:3003");
    ws.onmessage = (ev)=>{
      const data = JSON.parse(ev.data);
      if(data.type==="initial_state"){
        setUsers(data.users);
      }
      if(data.type === "join"){
        setUsers(u=>[...u,{id:data.userId}]);
      }
      if(data.type==="leave"){
        setUsers(u=>u.filter(x=>x.id!==data.userId))
      }
      
    }
    ws.onopen = ()=>{
        ws.send(JSON.stringify({
          type : "join",
          boardId:Number(boardId),
          token : token
        }))
      }

  },[])


  return <div>
    You are on board {boardId}
    Currently active users - {JSON.stringify(users)}
    <div style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
      }}>
        {users.map(user => (
          <div key={user.id} title={user.username}>
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.username}
                width="42"
                height="42"
                style={{
                  borderRadius: "50%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div style={{
                width: "42px",
                height: "42px",
                borderRadius: "50%",
                background: "#64748b",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                {user.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        ))}
      </div>
  </div>
}

export default App;
