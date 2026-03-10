
import { NextResponse } from 'next/server';
import { connectDb } from '../../../../../helper/db';
import { Admin } from '../../../../../models/admin';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

/**
 * POST: Admin Login
 * @route POST /api/Auth/admin/login
 * @access Public
 */
export async function POST(request) {
  try {
    
    await connectDb();

  
    const body = await request.json();
    const { email, password } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Email and password are required'
        },
        { status: 400 }
      );
    }

    // Find admin by email
    const admin = await Admin.findOne({
      email: email.toLowerCase().trim()
    });

    if (!admin) {
      return NextResponse.json(
        {
          message: 'Invalid credentials',
          error: 'No account found with this email'
        },
        { status: 401 }
      );
    }

    // Check if account is active
    if (!admin.isActive) {
      return NextResponse.json(
        {
          message: 'Account inactive',
          error: 'Your account has been deactivated. Please contact support.'
        },
        { status: 403 }
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      password,
      admin.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          message: 'Invalid credentials',
          error: 'Incorrect password'
        },
        { status: 401 }
      );
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: admin._id,
        email: admin.email,
        userType: 'admin'
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Prepare response data (exclude sensitive information)
    const adminData = {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      phone: admin.phone,
      department: admin.department,
      isActive: admin.isActive
    };

    // Return success response with token
    return NextResponse.json(
      {
        message: 'Login successful',
        token,
        data: adminData
      },
      { 
        status: 200,
        headers: {
          'Set-Cookie': `token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${7 * 24 * 60 * 60}`
        }
      }
    );

  } catch (error) {
    console.error('Login error:', error);

    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to login'
      },
      { status: 500 }
    );
  }
}

/**
 * GET: Get current logged-in admin info (verify token)
 * @route GET /api/auth/admin/login
 * @access Private
 */
export async function GET(request) {
  try {
    // Get token from authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          message: 'Unauthorized',
          error: 'No token provided'
        },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Connect to database
    await connectDb();

    // Get admin data
    const admin = await Admin.findById(decoded.userId).select('-password');

    if (!admin) {
      return NextResponse.json(
        {
          message: 'Admin not found',
          error: 'Invalid token'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Token valid',
        data: admin
      },
      { status: 200 }
    );

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        {
          message: 'Invalid token',
          error: 'Token verification failed'
        },
        { status: 401 }
      );
    }

    if (error.name === 'TokenExpiredError') {
      return NextResponse.json(
        {
          message: 'Token expired',
          error: 'Please login again'
        },
        { status: 401 }
      );
    }

    console.error('Token verification error:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message
      },
      { status: 500 }
    );
  }
}
