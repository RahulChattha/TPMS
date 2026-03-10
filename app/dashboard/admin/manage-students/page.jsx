// Path: /dashboard/admin/manage-students/page.jsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ManageStudentsPage() {
  const router = useRouter();
  const [adminData, setAdminData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);

  // Filter states
  const [filters, setFilters] = useState({
    placementStatus: 'All',
    minCGPA: '',
    maxCGPA: '',
    graduationYear: 'All',
    branch: 'All'
  });

  const [availableYears, setAvailableYears] = useState([]);
  const [availableBranches, setAvailableBranches] = useState([]);

  // Check authentication and fetch initial data
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedAdminData = localStorage.getItem('adminData');

    if (!token || !storedAdminData) {
      router.push('/login/admin');
      return;
    }

    try {
      const parsedAdminData = JSON.parse(storedAdminData);
      setAdminData(parsedAdminData);
      fetchStudents(1, parsedAdminData);
      generateFilterOptions();
    } catch (error) {
      console.error('Error parsing admin data:', error);
      router.push('/login/admin');
    }
  }, [router]);

  const generateFilterOptions = () => {
    // Generate years from 2020 to 2030
    const years = [];
    for (let i = 2020; i <= 2030; i++) {
      years.push(i);
    }
    setAvailableYears(years);

    // Common branches in engineering
    const branches = [
      'CSE',
      'IT',
      'ECE',
      'EEE',
      'Mechanical',
      'Civil',
      'Chemical',
      'Biotechnology'
    ];
    setAvailableBranches(branches);
  };

  const fetchStudents = async (page = 1, adminDataToUse = null) => {
    try {
      const token = localStorage.getItem('authToken');
      const adminDataRef = adminDataToUse || adminData;

      if (!token) return;

      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', 15);

      if (searchTerm) {
        params.append('search', searchTerm);
      }

      if (filters.placementStatus && filters.placementStatus !== 'All') {
        params.append('placementStatus', filters.placementStatus);
      }

      if (filters.minCGPA) {
        params.append('minCGPA', filters.minCGPA);
      }

      if (filters.maxCGPA) {
        params.append('maxCGPA', filters.maxCGPA);
      }

      if (filters.graduationYear && filters.graduationYear !== 'All') {
        params.append('graduationYear', filters.graduationYear);
      }

      if (filters.branch && filters.branch !== 'All') {
        params.append('branch', filters.branch);
      }

      const response = await fetch(`/api/Student?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setStudents(data.data);
        setTotalStudents(data.pagination.total);
        setTotalPages(data.pagination.pages);
        setCurrentPage(page);
      } else {
        console.error('Error fetching students:', data.error);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setLoading(true);
    fetchStudents(1);
  };

  const handleResetFilters = () => {
    setFilters({
      placementStatus: 'All',
      minCGPA: '',
      maxCGPA: '',
      graduationYear: 'All',
      branch: 'All'
    });
    setSearchTerm('');
    setCurrentPage(1);
    setLoading(true);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    setLoading(true);
    fetchStudents(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= totalPages) {
      setLoading(true);
      fetchStudents(newPage);
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Placed':
        return 'bg-green-100 text-green-800';
      case 'Not Placed':
        return 'bg-red-100 text-red-800';
      case 'Higher Studies':
        return 'bg-blue-100 text-blue-800';
      case 'Not Interested':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!adminData) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50">
      {/* Navigation Bar */}
      <nav className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard/admin" className="text-white hover:text-purple-100 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </Link>
              <h1 className="text-2xl font-bold text-white">Manage Students</h1>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border-l-4 border-purple-600">
          <div className="flex items-center mb-6">
            <div className="bg-purple-100 p-2 rounded-lg mr-3">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-purple-900">Filter Students</h2>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name, email, or enrollment number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-1 rounded transition-colors"
              >
                Search
              </button>
            </div>
          </form>

          {/* Filter Grid */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            {/* Placement Status */}
            <div>
              <label className="block text-sm font-medium text-purple-700 mb-2">Placement Status</label>
              <select
                value={filters.placementStatus}
                onChange={(e) => handleFilterChange('placementStatus', e.target.value)}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              >
                <option value="All">All Status</option>
                <option value="Placed">Placed</option>
                <option value="Not Placed">Not Placed</option>
                <option value="Higher Studies">Higher Studies</option>
                <option value="Not Interested">Not Interested</option>
              </select>
            </div>

            {/* CGPA Range */}
            <div>
              <label className="block text-sm font-medium text-purple-700 mb-2">Min CGPA</label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                placeholder="0"
                value={filters.minCGPA}
                onChange={(e) => handleFilterChange('minCGPA', e.target.value)}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-purple-700 mb-2">Max CGPA</label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                placeholder="10"
                value={filters.maxCGPA}
                onChange={(e) => handleFilterChange('maxCGPA', e.target.value)}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
            </div>

            {/* Graduation Year */}
            <div>
              <label className="block text-sm font-medium text-purple-700 mb-2">Graduation Year</label>
              <select
                value={filters.graduationYear}
                onChange={(e) => handleFilterChange('graduationYear', e.target.value)}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              >
                <option value="All">All Years</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            {/* Branch */}
            <div>
              <label className="block text-sm font-medium text-purple-700 mb-2">Branch</label>
              <select
                value={filters.branch}
                onChange={(e) => handleFilterChange('branch', e.target.value)}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              >
                <option value="All">All Branches</option>
                {availableBranches.map((branch) => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleApplyFilters}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-md"
            >
              Apply Filters
            </button>
            <button
              onClick={handleResetFilters}
              className="px-6 py-2 border-2 border-purple-300 text-purple-700 rounded-lg hover:bg-purple-50 transition-all font-medium"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Results Summary */}
        <div className="mb-4 text-gray-600">
          <p>
            Showing <span className="font-semibold text-purple-900">{students.length}</span> of{' '}
            <span className="font-semibold text-purple-900">{totalStudents}</span> students
          </p>
        </div>

        {/* Students Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading students...</p>
          </div>
        ) : students.length > 0 ? (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white">
                    <th className="px-6 py-3 text-left text-sm font-semibold">Name</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Enrollment</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Branch</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">CGPA</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Grad Year</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Placement Status</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Email</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold">Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {students.map((student, index) => {
                    const isPlaced = student.placementInfo?.placementStatus === 'Placed';
                    return (
                      <tr key={index} className="hover:bg-purple-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {student.personalInfo.firstName} {student.personalInfo.lastName}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {student.academicInfo.enrollmentNumber}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {student.academicInfo.branch}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {student.academicInfo.cgpa.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {student.academicInfo.expectedGraduationYear}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeColor(student.placementInfo?.placementStatus)}`}>
                            {student.placementInfo?.placementStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 truncate">
                          {student.personalInfo.email}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {student.personalInfo.phone}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200 flex justify-between items-center">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-purple-300 text-purple-600 rounded-lg hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page <span className="font-semibold">{currentPage}</span> of{' '}
                  <span className="font-semibold">{totalPages}</span>
                </span>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-purple-300 text-purple-600 rounded-lg hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m0 0h6m0-6v6m0 0v6" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Students Found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your filters or search criteria</p>
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
