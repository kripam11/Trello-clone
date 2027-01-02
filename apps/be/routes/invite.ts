
import { Router } from "express";
import {prisma} from "db";
import { auth } from "../middleware";
import { memberInviteSchema } from "@repo/zod/zodd";

const inviteRouter = Router();

inviteRouter.post("/invite",auth, async (req,res)=>{
    const parsedData = await memberInviteSchema.safeParse(req.body);
    if(!parsedData.success){
        return res.status(400).json({
            message : "Invalid inputs"
        })
    }

    const userId = req.userId;
    const orgId = parsedData.data.orgId;
    const invitedUser = parsedData.data.username;

    const admin = await prisma.membership.findFirst({
        where : {
            orgId,
            userId,
            role : "admin"
        }
    })

    if (!admin) {
        return res.status(403).json({
            message: "Only admin can invite users"
        });
    }
    // Check if invited user exists
    const user = await prisma.user.findUnique({
        where: {
            username : invitedUser
        }
    });
    if (!user) {
        return res.status(404).json({
            message: "User not found"
        });
    }
    const invitedUserId = user.id;
    // Check existing membership
    const existingMembership = await prisma.membership.findFirst({
        where: {
            orgId,
            userId: invitedUserId
        }
    });

    if (existingMembership) {
        return res.status(409).json({
            message: "User already belongs to this organization"
        });
    }
    const invitation = await prisma.invitations.create({
        data: {
            username : invitedUser,
            orgId,
            invitedBy : invitedUserId,
            role: "member"
        }
    });

    return res.status(200).json({
        message: "User invited successfully",
        invitationId : invitation.id
    });

})

inviteRouter.post("/invite/:inviteId",auth,async (req,res)=>{
    const userId = req.userId;
    const inviteId = Number(req.params.inviteId);

    if (!Number.isInteger(inviteId) || inviteId <= 0) {
        return res.status(400).json({
            message: "Invalid invitation id"
        });
    }
    const invite = await prisma.invitations.findUnique({
        where : {
            id : inviteId
        }
    })
    if(!invite){
        return res.status(404).json({
            message : "Invalid invitation id"
        })
    }

    // Check whether invitation belongs to logged-in user
    const user = await prisma.user.findUnique({
        where: {
            id: userId
        }
    });

    if (!user || user.username !== invite.username) {
        return res.status(403).json({
            message: "This invitation is not for you"
        });
    }

    // Check invitation status
    if (invite.status !== "PENDING") {
        return res.status(400).json({
            message: "Invitation is no longer pending"
        });
    }
    // Add user to organization and accept invitation
    await prisma.$transaction([
        prisma.membership.create({
            data: {
                userId,
                orgId: invite.orgId,
                role: invite.role
            }
        }),
        prisma.invitations.update({
            where: {
                id: inviteId
            },
            data: {
                status: "ACCEPTED"
            }
        })
    ]);
    return res.status(200).json({
        message: "Invitation accepted successfully"
    });

})

export default inviteRouter;
