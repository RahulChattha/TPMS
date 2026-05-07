import { NextResponse } from 'next/server';
import { connectDb } from '../../../../helper/db';
import { Student } from '../../../../models/student';
import jwt from 'jsonwebtoken';

export async function GET(request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    await connectDb();

    const { searchParams } = new URL(request.url);
    const studentIdQuery = searchParams.get('studentId');
    const studentId = decoded.userType === 'student' ? decoded.userId : studentIdQuery;

    if (!studentId) {
      return NextResponse.json({ message: 'Validation error', error: 'studentId is required' }, { status: 400 });
    }

    const student = await Student.findById(studentId)
      .select('personalInfo academicInfo placementInfo')
      .populate({
        path: 'placementInfo.appliedCompanies.companyId',
        select: 'companyName jobDetails packageDetails timeline status'
      })
      .lean();

    if (!student) {
      return NextResponse.json({ message: 'Student not found', error: 'Invalid student ID' }, { status: 404 });
    }

    const applications = (student.placementInfo.appliedCompanies || []).map((application) => ({
      company: application.companyId || null,
      status: application.status,
      appliedAt: application.appliedAt,
      updatedAt: application.updatedAt || null
    }));

    return NextResponse.json({ message: 'Applications retrieved successfully', data: applications, student }, { status: 200 });
  } catch (error) {
    console.error('My application error:', error);
    return NextResponse.json(
      { message: 'Server error', error: error.message || 'Unable to retrieve applications' },
      { status: 500 }
    );
  }
}
