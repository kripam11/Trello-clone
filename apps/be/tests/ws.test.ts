import {describe,it,beforeAll,expect} from "bun:test";
import axios from "axios";


const BACKEND_URL = "http://localhost:3000/api/v1";
const USER_EMAIL = `kripa${Math.random()}@gmail.com`; 
const USER2_EMAIL = `kripa${Math.random()}@gmail.com`; 
const USER_PASS = "1234567"
const WS_URL = "ws://localhost:3003";




describe("Realtime tests",()=>{
    let jwtToken1  = "";
    let jwtToken2  = "";
    let boardId = "";
    let userOrg = "";
    beforeAll(async ()=>{
          await axios.post(`${BACKEND_URL}/signup`,{
            username : USER_EMAIL,
            password : USER_PASS
        })

        const response =await  axios.post(`${BACKEND_URL}/signin`,{
            username : USER_EMAIL,
            password : USER_PASS
        })
        jwtToken1 =  response.data.token


        await axios.post(`${BACKEND_URL}/signup`,{
            username : USER2_EMAIL,
            password : USER_PASS
        })

        const response2 =await  axios.post(`${BACKEND_URL}/signin`,{
            username : USER2_EMAIL,
            password : USER_PASS
        })
        jwtToken2 = response2.data.token;
          const response3 = await axios.post(`${BACKEND_URL}/organization_create`,{
            name : "swiggy",
            description : "a food servicer company"
        },{
            headers : {
                authorization : `Bearer ${jwtToken1}`
            }
        })
        userOrg = response3.data.data.id

        const response4 = await axios.post(`${BACKEND_URL}/boards/create`,{
            
            title : "backend board team",
            orgId : userOrg
        },{
            headers : {
                authorization : `Bearer ${jwtToken1}`
            }
        })
        boardId = response4.data.data.id

        const response5 = await axios.post(`${BACKEND_URL}/invite`,{
            username : USER2_EMAIL,
            orgId : userOrg
        },{
            headers : {
                authorization : `Bearer ${jwtToken1}`
            }
        })

        const response6 = await axios.post(`${BACKEND_URL}/invite/${response5.data.invitationId}`,{},{
            headers : {
                authorization : `Bearer ${jwtToken2}`
            }
        })
    },15000)

    it("should not be able to connect if token is invalid",async ()=>{
        await new Promise(resolve =>{
            const ws = new WebSocket(`${WS_URL}?token=asdfghjk`);
            ws.onclose = resolve
        })

    })

    it("should be able to connect if token is valid",async ()=>{
        await new Promise<void>((resolve, reject)=>{
            const ws = new WebSocket(`${WS_URL}?token=${jwtToken1}`);
            // ws.onclose = ()=>{
            //     expect.fail();
            //     resolve
            // }
            // ws.onopen = ()=>{
            //     setTimeout(()=>{
            //         resolve
            //         // ws.close()
            //     },30000)
            // }
            ws.onopen = () => {
            ws.close();
            resolve();
        };

        ws.onerror = () => {
            reject(new Error("WebSocket connection failed"));
        };

        ws.onclose = () => {
            // Expected after successful connection.
        };
        })

    })

 it("if user1 joins, user2 should receive a join event", async () => {
    const ws1 = new WebSocket(`${WS_URL}?token=${jwtToken1}`);
    const ws2 = new WebSocket(`${WS_URL}?token=${jwtToken2}`);

    await Promise.all([new Promise(r => ws1.onopen = r),new Promise(r => ws2.onopen = r)]);

    let receivedMessage = 0;

    const messagePromise = new Promise<void>(resolve => {
        ws1.onmessage = (ev) => {
            const parsedMessage = JSON.parse(ev.data.toString());

            if (receivedMessage === 0) {
                expect(parsedMessage.type).toBe("initial_state");
                receivedMessage++;
            } else {
                expect(parsedMessage.type).toBe("join");
                resolve();
            }
        };
    });

    ws1.send(JSON.stringify({
        type: "join",
        boardId
    }));

    await new Promise(r => setTimeout(r, 100));

    ws2.send(JSON.stringify({
        type: "join",
        boardId
    }));

    await messagePromise;

    ws1.close();
    ws2.close();
});
})