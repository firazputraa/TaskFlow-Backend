import bcrypt from 'bcrypt';
import {prisma} from '../lib/prisma';
import {generateToken} from '../utils/jwt';
import {
  BadRequestError, UnauthorizedError, ConflictError, NotFoundError
} from '../utils/errors'

export const registerUser = async (
  name: string,
  email: string,
  password: string,
) => {
  const cleanName = typeof name === 'string' ? name.trim():"";
  const cleanEmail = typeof email == 'string' ? email.trim():'';
  if (!cleanName || !cleanEmail || !password){
    throw new BadRequestError("name, email, and password are required");
  }
  if(password.length < 6){
    throw new BadRequestError("password must be at least 6 character")
  }
  
  const existingUser = await prisma.user.findUnique({
    where: {email}
  });
  if (existingUser){
    throw new ConflictError('Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash
    },
    select:{
      id:true,
      name:true,
      email:true,
      currentStreak:true,
      longestStreak:true,
      defaultFocusMins:true
    },
  });

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name,
  })
  return {user, token}
}

export const loginUser = async (email: string, password:string) => {
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  if (!cleanEmail || !password) {
    throw new BadRequestError('Email and Password are required');
  }

  const user = await prisma.user.findUnique({
    where: {
      email:cleanEmail
    },
  });
  if(!user){
    throw new BadRequestError('Invalid credentials: User not found');
  }
  const isPasswordvalid = await bcrypt.compare(password, user.passwordHash);
  if(!isPasswordvalid){
    throw new BadRequestError('Invalid password');
  }

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name
  })
  return{
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      defaultFocusMin: user.defaultFocusMins,
    }
  }
};

