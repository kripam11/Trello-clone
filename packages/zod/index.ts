import {z} from "zod";


export const SignupSchema = z.object({
    username : z.email(),
    password : z.string().min(6)
})
export const SigninSchema = z.object({
    username : z.email(),
    password : z.string().min(6)
})


export const OrgSchema = z.object({
    name : z.string().min(3),
    description : z.string()
})


export const BoardSchema = z.object({
  title: z.string().min(1),
  orgId: z.number().int().positive(),
});

export const IssueSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  boardId: z.number().int().positive(),
});

export const MembershipSchema = z.object({
  userId: z.number().int().positive(),
  orgId: z.number().int().positive(),
  role: z.string(),
});
export const memberInviteSchema = z.object({
  username : z.email(),
  orgId : z.number().int().positive()
})

export const SectionSchema = z.object({
  title: z.string().min(1),
  boardId: z.number().int().positive(),
});

export const IssueMappingSchema = z.object({
  userId: z.number().int().positive(),
  issueId: z.number().int().positive(),
});

export const CommentsSchema = z.object({
  connID: z.number().int(),
  issueId: z.number().int().positive(),
});

export const PendingMembershipSchema = z.object({
  username: z.string().min(3),
  orgId: z.number().int().positive(),
});

