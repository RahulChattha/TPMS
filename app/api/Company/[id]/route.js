import { NextResponse } from 'next/server';
import { connectDb } from '../../../../helper/db';
import { Company } from '../../../../models/company';
import { Student } from '../../../../models/student';
import jwt from 'jsonwebtoken';

/**
 * GET: Get a specific company by ID
 * @route GET /api/Company/[id]
 * @access Private (Admin only)
 */
export async function GET(request, { params }) {
  try {
    await connectDb();

    // Verify admin authentication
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

    // Verify and decode token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return NextResponse.json(
        {
          message: 'Invalid token',
          error: 'Token verification failed'
        },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (decoded.userType !== 'admin') {
      return NextResponse.json(
        {
          message: 'Forbidden',
          error: 'Only admins can view company details'
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Find company by ID
    const company = await Company.findById(id)
      .populate('appliedStudents.studentId', 'name email rollNumber')
      .exec();

    if (!company) {
      return NextResponse.json(
        {
          message: 'Company not found',
          error: 'No company found with the provided ID'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Company retrieved successfully',
        data: company
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching company:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to fetch company'
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectDb();

    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    if (decoded.userType !== 'admin') {
      return NextResponse.json({ message: 'Forbidden', error: 'Only admins can update company details' }, { status: 403 });
    }

    const { id } = params;
    const body = await request.json();
    const { message, recipientCount } = body;

    if (!message && !body.selectedStudentsFile) {
      return NextResponse.json({ message: 'Nothing to update', error: 'Provide message or selectedStudentsFile' }, { status: 400 });
    }

    const company = await Company.findById(id).exec();
    if (!company) {
      return NextResponse.json({ message: 'Company not found', error: 'No company found with the provided ID' }, { status: 404 });
    }

    const updates = {};

    if (message) {
      updates.$push = {
        communications: {
          message,
          sentBy: decoded.userId || decoded.id || null,
          sentAt: new Date(),
          recipientCount: typeof recipientCount === 'number' ? recipientCount : (company.appliedStudents?.length || 0)
        }
      };
    }

    if (body.selectedStudentsFile) {
      updates.selectedStudentsFile = {
        fileName: body.selectedStudentsFile.fileName,
        fileUrl: body.selectedStudentsFile.fileUrl,
        uploadedAt: new Date()
      };
    }

    const updatedCompany = await Company.findByIdAndUpdate(id, updates, { new: true })
      .populate('appliedStudents.studentId', 'name email rollNumber')
      .exec();

    return NextResponse.json({ message: 'Company updated successfully', data: updatedCompany }, { status: 200 });
  } catch (error) {
    console.error('Error updating company:', error);
    return NextResponse.json({ message: 'Server error', error: error.message || 'Failed to update company' }, { status: 500 });
  }
}