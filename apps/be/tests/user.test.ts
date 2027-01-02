import {test,expect} from "bun:test";
import axios from "axios";
// import { sum } from ".";

//pass string ki kya test kr rha h
// test("Should be able to add two negative numbers",()=>{
//     const ans = sum(-1,-2);
//     expect(ans).toBe(-3);
// })

// test("Should be able to add two big numbers",()=>{
//     const ans = sum(1000000,3000005);
//     expect(ans).toBe(4000005);
// })/

const BACKEND_URL = "http://localhost:3000/api/v1";
const USER_EMAIL = `kripa${Math.random()}@gmail.com`;
const USER_PASS = "1234567"
test("Sign up shouldn't work if email not provided", async()=>{
    try{
        const response = await axios.post(`${BACKEND_URL}/signup`,{
        password : USER_PASS
    })
    expect.fail();
    }
    catch(e : any){
        // console.log(e.status)
        expect(e.response.status).toBe(400)
    }
})

test("Sign up shouldn't work if password not provided", async()=>{
    try{
        const response = await axios.post(`${BACKEND_URL}/signup`,{
        username : USER_EMAIL
    })
    expect.fail();
    }
    catch(e:any){
        // console.log(e.status)
        expect(e.response.status).toBe(400)
    }
})

test("Sign up shouldn't work if invalid email is provided", async()=>{
    try{
        const response = await axios.post(`${BACKEND_URL}/signup`,{
        username : "harkirat",
        password : USER_PASS
    })
    expect.fail();
    }
    catch(e:any){
        // console.log(e.status)
        expect(e.response.status).toBe(400)
    }
})

// slow as it runs on neon(db)
test("Sign up should work if valid email and password is provided", async()=>{
    const response = await axios.post(`${BACKEND_URL}/signup`,{
        username : USER_EMAIL,
        password : USER_PASS

    },15000)
    expect(response.status).toBe(200);
    expect(response.data.message).toBe("Signup Successfull");
})



// axios store response and status 
// e.status                 // HTTP status
// e.response.status        // HTTP status
// e.response.data.message  // Backend error message


test("Sign up shouldn't work if email used more than once", async()=>{

    try{
        await axios.post(`${BACKEND_URL}/signup`,{
        username : USER_EMAIL,
        password : USER_PASS
    })
    expect.fail("Sign up failed");
    }
    catch(e : any){
        expect(e.response.status).toBe(402);
       expect(e.response.data.message).toBe("User already exists");
    }
})



