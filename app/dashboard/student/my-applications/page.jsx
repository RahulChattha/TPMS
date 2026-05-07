'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function MyApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [studentName, setStudentName] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedUserData = localStorage.getItem('userData');

    if (!token || !storedUserData) {
      router.push('/login/student');
      return;
    }

    try {
      const parsedUserData = JSON.parse(storedUserData);
      setStudentName(`${parsedUserData.personalInfo.firstName} ${parsedUserData.personalInfo.lastName}`);
      fetchApplications(token);
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push('/login/student');
    }
  }, [router]);

  const fetchApplications = async (token) => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/Application/my_application', {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || data.message || 'Unable to load applications');
        return;
      }

      setApplications(data.data || []);
    } catch (error) {
      console.error('Error loading applications:', error);
      setErrorMessage('Network error while loading applications. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return 'N/A';
    try {
      return new Date(value).toLocaleString();
    } catch {
      return value;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <Link href="/dashboard/student" className="text-blue-600 hover:text-blue-800 font-semibold">
                ← Back to Dashboard
              </Link>
            </div>
            <div className="text-sm text-gray-600">{studentName || 'Student'} &middot; My Applications</div>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Application Tracker</h1>
          <p className="mt-2 text-gray-600">Track your job applications, status updates, and application dates from one place.</p>
        </div>

        {errorMessage && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <p className="font-medium">Unable to load applications</p>
            <p>{errorMessage}</p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center text-gray-600">
            <p className="text-lg font-medium">No applications found yet.</p>
            <p className="mt-2">Visit the job board to apply for available opportunities.</p>
            <Link href="/dashboard/student/browse-jobs" className="mt-4 inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {applications.map((application, index) => (
              <div key={`${application.company?._id || index}-${application.appliedAt}`} className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
                <div className="px-6 py-5 sm:px-8 sm:py-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between md:gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{application.company?.companyName || 'Unknown Company'}</h2>
                      <p className="mt-2 text-sm text-gray-600">{application.company?.jobDetails?.jobRole || 'Role not available'}</p>
                    </div>
                    <div className="mt-4 md:mt-0 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-600"></span>
                      {application.status}
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl bg-gray-50 p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Applied On</dt>
                      <dd className="mt-2 text-sm text-gray-900">{formatDate(application.appliedAt)}</dd>
                    </div>
                    <div className="rounded-2xl bg-gray-50 p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Company Status</dt>
                      <dd className="mt-2 text-sm text-gray-900">{application.company?.status || 'Unknown'}</dd>
                    </div>
                    <div className="rounded-2xl bg-gray-50 p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Registration Deadline</dt>
                      <dd className="mt-2 text-sm text-gray-900">{formatDate(application.company?.timeline?.registrationEndDate)}</dd>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-gray-200 pt-5 text-sm text-gray-600">
                    <p>{application.company?.jobDetails?.jobDescription || 'No description available.'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
