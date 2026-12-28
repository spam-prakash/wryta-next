import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import connectDB from '@/lib/db'
import User from '@/'
