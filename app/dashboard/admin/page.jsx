// Path: /dashboard/admin/page.jsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminDashboard() {
  const router = useRouter();
  const [adminData, setAdminData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [totalApplications, setTotalApplications] = useState(0);

  // Check if admin is logged in
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedAdminData = localStorage.getItem('adminData');

    // Redirect to login if not authenticated
    if (!token || !storedAdminData) {
      router.push('/login/admin');
      return;
    }

    try {
      const parsedAdminData = JSON.parse(storedAdminData);
      setAdminData(parsedAdminData);
    } catch (error) {
      console.error('Error parsing admin data:', error);
      router.push('/login/admin');
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Fetch companies and applications data
  useEffect(() => {
    const fetchCompaniesData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) return;

        const response = await fetch('/api/Company?status=Active', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setCompanies(data.data || []);
          
          // Calculate total applications
          const totalApps = (data.data || []).reduce((sum, company) => {
            return sum + (company.appliedStudents ? company.appliedStudents.length : 0);
          }, 0);
          setTotalApplications(totalApps);
        }
      } catch (error) {
        console.error('Error fetching companies data:', error);
      }
    };

    if (adminData) {
      fetchCompaniesData();
    }
  }, [adminData]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('adminData');
    router.push('/login/admin');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!adminData) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="bg-purple-600 rounded-full p-2">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h1 className="text-xl font-bold text-gray-900">
                  Admin Panel
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Admin Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                  className="flex items-center space-x-2 text-gray-700 hover:text-purple-600 transition-colors"
                >
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <span className="font-medium hidden sm:inline">{adminData.name}</span>
                  <svg className={`w-4 h-4 transform transition-transform ${adminDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </button>

                {adminDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl z-50 border border-gray-200">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-sm text-gray-600">Admin Profile</p>
                    </div>
                    <div className="px-4 py-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 text-sm">Name:</span>
                        <span className="font-medium text-gray-900 text-right">{adminData.name}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 text-sm">Email:</span>
                        <span className="font-medium text-gray-900 text-right text-xs">{adminData.email}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 text-sm">Phone:</span>
                        <span className="font-medium text-gray-900">{adminData.phone}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 text-sm">Department:</span>
                        <span className="font-medium text-gray-900">{adminData.department || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 text-sm">Status:</span>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                          adminData.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {adminData.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <div className="border-t border-gray-200 px-4 py-2">
                      <button
                        onClick={handleLogout}
                        className="w-full bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors text-sm font-medium"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
                <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 12H9m6 0a6 6 0 11-12 0 6 6 0 0112 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Companies</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m7 8a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Placements</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
                <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Drives</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Profile & Quick Actions */}
        <div className="mb-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Link 
                href="/dashboard/admin/manage-students"
                className="text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-md transition-colors block"
              >
                <div className="font-medium text-purple-900">Manage Students</div>
                <div className="text-sm text-purple-600">View all students</div>
              </Link>
              <Link 
                href="/dashboard/admin/manage-companies"
                className="text-left px-4 py-3 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors block"
              >
                <div className="font-medium text-indigo-900">Manage Companies</div>
                <div className="text-sm text-indigo-600">View posted opportunities</div>
              </Link>
              <Link 
                href="/dashboard/admin/post-opportunity"
                className="text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors block"
              >
                <div className="font-medium text-blue-900">Post Opportunity</div>
                <div className="text-sm text-blue-600">Register companies</div>
              </Link>
              <Link 
                href="/dashboard/admin/statistics"
                className="text-left px-4 py-3 bg-green-50 hover:bg-green-100 rounded-md transition-colors block"
              >
                <div className="font-medium text-green-900">View Statistics</div>
                <div className="text-sm text-green-600">Check analytics</div>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          {companies.length === 0 ? (
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-4 text-gray-500">No companies posted yet</p>
              <p className="text-sm text-gray-400">Company postings will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-lg font-semibold text-blue-900">Total Applications Received</h4>
                    <p className="text-2xl font-bold text-blue-600">{totalApplications}</p>
                  </div>
                  <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              
              <div>
                <h4 className="text-md font-semibold text-gray-900 mb-3">Companies Posted</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {companies.slice(0, 5).map((company, index) => (
                    <div key={company._id || index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{company.companyName}</p>
                        <p className="text-sm text-gray-600">{company.jobDetails?.jobRole}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">{company.appliedStudents?.length || 0} applications</p>
                        <p className="text-xs text-gray-500">
                          {company.status === 'Active' ? 'Active' : company.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {companies.length > 5 && (
                  <p className="text-sm text-gray-500 mt-2 text-center">
                    And {companies.length - 5} more companies...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
