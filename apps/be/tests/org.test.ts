import {test,expect,describe, it,beforeAll} from "bun:test";
import axios from "axios";
import { response } from "express";


const BACKEND_URL = "http://localhost:3000/api/v1";
const USER_EMAIL = `kripa${Math.random()}@gmail.com`; 
const USER2_EMAIL = `kripa${Math.random()}@gmail.com`; 
const USER_PASS = "1234567"
const userOrg = ""

describe("all organization tests",()=>{
    let jwtToken1  = "";
    let jwtToken2  = "";
    beforeAll(async()=>{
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
        const userOrg = response3.data.data.id

    },15000)
describe("Organization creation tests", ()=>{
    it("is able to create an organization with right inputs",async ()=>{
        const response = await axios.post(`${BACKEND_URL}/organization_create`,{
            name : "swiggy",
            description : "a food servicer company"
        },{
            headers : {
                authorization : `Bearer ${jwtToken1}`
            }
        })
        expect(response.data.message).toBe("Organization created successfully");
    })
    it("is able to fail an organization if description is not provided",async ()=>{
        try {
            const response = await axios.post(`${BACKEND_URL}/organization_create`,{
            name : "swiggy"
        },{
            headers : {
                authorization : `Bearer ${jwtToken1}`
            }
        })
        } catch(e : any){
            expect(e.response.status).toBe(400);
            expect(e.response.data.message).toBe("Incorrect Inputs");
        }
        
       
    })
})

describe("Organization updation tests", ()=>{
    it("is not able to update an organization if user doesn't own it",async ()=>{
        try{
            const response = await axios.put(`${BACKEND_URL}/organization/${userOrg}`, ()=>{
            name : "swiggy2"
        },{
            headers : {
                authorization : `Bearer ${jwtToken2}`
            }
        })
        expect.fail();
        } catch(e){
            
        }
    })
})
})