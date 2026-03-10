'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function StatisticsPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterBranch, setFilterBranch] = useState('All');
  const [filterCompany, setFilterCompany] = useState('All');
  const [filterPackageMin, setFilterPackageMin] = useState('');
  const [filterPackageMax, setFilterPackageMax] = useState('');

  const fetchStats = async (branch = 'All', company = 'All', minPkg = '', maxPkg = '') => {
    try {
      setLoading(true);
      
      // Get token from localStorage
      const authToken = localStorage.getItem('authToken');
      
      if (!authToken) {
        throw new Error('No authentication token found. Please login again.');
      }

      const params = new URLSearchParams();
      if (branch !== 'All') params.append('branch', branch);
      if (company !== 'All') params.append('company', company);
      if (minPkg) params.append('minPackage', minPkg);
      if (maxPkg) params.append('maxPackage', maxPkg);

      const response = await fetch(`/api/Statistics?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        // If unauthorized, redirect to login
        if (response.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('adminData');
          router.push('/login/admin');
          throw new Error('Session expired. Please login again.');
        }
        
        throw new Error(errorData.error || `Failed to fetch statistics: ${response.status}`);
      }
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check if user is authenticated
    const authToken = localStorage.getItem('authToken');
    
    if (!authToken) {
      router.push('/login/admin');
      return;
    }
    
    // Fetch initial statistics
    fetchStats(filterBranch, filterCompany, filterPackageMin, filterPackageMax);
  }, []);

  const handleApplyFilters = () => {
    fetchStats(filterBranch, filterCompany, filterPackageMin, filterPackageMax);
  };

  const handleResetFilters = () => {
    setFilterBranch('All');
    setFilterCompany('All');
    setFilterPackageMin('');
    setFilterPackageMax('');
    fetchStats('All', 'All', '', '');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50 p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
            Placement Statistics
          </h1>
          <p className="text-gray-600 mt-2">Track and analyze placement data</p>
        </div>
        <Link
          href="/dashboard/admin"
          className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition"
        >
          Back to Dashboard
        </Link>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border-l-4 border-indigo-600">
        <h2 className="text-xl font-bold text-indigo-700 mb-4 flex items-center">
          <span className="bg-indigo-100 p-2 rounded-lg mr-3">📊</span>
          Filters
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Branch Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Branch</label>
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full px-4 py-2 border-2 border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="All">All Branches</option>
              {stats?.allBranches?.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          {/* Company Filter */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Company</label>
            <select
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              className="w-full px-4 py-2 border-2 border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="All">All Companies</option>
              {stats?.allCompanies?.map((company) => (
                <option key={company} value={company}>
                  {company}
                </option>
              ))}
            </select>
          </div>

          {/* Min Package */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Min Package (LPA)</label>
            <input
              type="number"
              value={filterPackageMin}
              onChange={(e) => setFilterPackageMin(e.target.value)}
              placeholder="0"
              className="w-full px-4 py-2 border-2 border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Max Package */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Max Package (LPA)</label>
            <input
              type="number"
              value={filterPackageMax}
              onChange={(e) => setFilterPackageMax(e.target.value)}
              placeholder="100"
              className="w-full px-4 py-2 border-2 border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 items-end">
            <button
              onClick={handleApplyFilters}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition font-semibold"
            >
              Apply Filters
            </button>
            <button
              onClick={handleResetFilters}
              className="flex-1 px-4 py-2 border-2 border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition font-semibold"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Total Placed</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{stats?.totalPlaced || 0}</p>
            </div>
            <div className="text-4xl">🎓</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Average Package</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                ₹{stats?.packageStats?.avgPackage?.toFixed(2) || 0} LPA
              </p>
            </div>
            <div className="text-4xl">💰</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Max Package</p>
              <p className="text-3xl font-bold text-purple-600 mt-2">
                ₹{stats?.packageStats?.maxPackage || 0} LPA
              </p>
            </div>
            <div className="text-4xl">🏆</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Min Package</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">
                ₹{stats?.packageStats?.minPackage || 0} LPA
              </p>
            </div>
            <div className="text-4xl">📈</div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Placed Students by Branch */}
        <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-600">
          <h3 className="text-xl font-bold text-blue-700 mb-6 flex items-center">
            <span className="bg-blue-100 p-2 rounded-lg mr-3">📊</span>
            Placed Students by Branch
          </h3>
          <div className="space-y-3">
            {stats?.byBranch?.length > 0 ? (
              stats.byBranch.map((item) => {
                const percentage = stats.totalPlaced > 0 ? (item.count / stats.totalPlaced) * 100 : 0;
                return (
                  <div key={item._id}>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-gray-700">{item._id || 'Unknown'}</span>
                      <span className="text-blue-600 font-bold">{item.count}</span>
                    </div>
                    <div className="w-full bg-blue-100 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-500">No data available</p>
            )}
          </div>
        </div>

        {/* Placed Students by Company */}
        <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-green-600">
          <h3 className="text-xl font-bold text-green-700 mb-6 flex items-center">
            <span className="bg-green-100 p-2 rounded-lg mr-3">🏢</span>
            Top Companies by Placements (Top 10)
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {stats?.byCompany?.length > 0 ? (
              stats.byCompany.map((item) => {
                const percentage = stats.totalPlaced > 0 ? (item.count / stats.totalPlaced) * 100 : 0;
                return (
                  <div key={item._id}>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-gray-700 text-sm">{item._id || 'Unknown'}</span>
                      <span className="text-green-600 font-bold">{item.count}</span>
                    </div>
                    <div className="w-full bg-green-100 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-500">No data available</p>
            )}
          </div>
        </div>

        {/* Package Distribution */}
        <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-purple-600 lg:col-span-2">
          <h3 className="text-xl font-bold text-purple-700 mb-6 flex items-center">
            <span className="bg-purple-100 p-2 rounded-lg mr-3">💰</span>
            Package Distribution
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
            {stats?.byPackage?.length > 0 ? (
              stats.byPackage.map((item, index) => {
                const packageLabel =
                  item._id === 'Other'
                    ? '30+ LPA'
                    : `${item._id}-${item._id === 25 ? '30' : item._id + 5} LPA`;
                return (
                  <div
                    key={index}
                    className="bg-gradient-to-b from-purple-100 to-purple-50 rounded-lg p-4 text-center border-2 border-purple-200"
                  >
                    <p className="text-sm font-semibold text-purple-700">{packageLabel}</p>
                    <p className="text-2xl font-bold text-purple-600 mt-2">{item.count}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      {stats.totalPlaced > 0
                        ? ((item.count / stats.totalPlaced) * 100).toFixed(1)
                        : 0}
                      %
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-500 col-span-full">No data available</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
