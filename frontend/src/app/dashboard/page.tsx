'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, Sparkles, BarChart, MessageCircle } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/lib/api';
import { Analysis, AnalysisType } from '@/types';
import ProfileSubmission from '@/components/Dashboard/ProfileSubmission';
import CircularProgress from '@/components/Analysis/CircularProgress';
import ChatInterface from '@/components/Chatbot/ChatInterface';
import ProgressionTrend from '@/components/Analytics/ProgressionTrend';
import ComparisonChart from '@/components/Analytics/ComparisonChart';

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    loadAnalyses();
  }, []);

  const loadAnalyses = async () => {
    try {
      const data = await api.getAnalyses();
      setAnalyses(data);
    } catch (error) {
      console.error('Failed to load analyses', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const handleAnalysisComplete = (newAnalyses: Analysis[]) => {
    loadAnalyses();
  };

  // Get only latest analyses for cards
  const getLatestAnalyses = () => {
    const latestByType: Record<string, Analysis> = {};
    
    analyses.forEach(analysis => {
      const existing = latestByType[analysis.analysisType];
      if (!existing || new Date(analysis.createdAt) > new Date(existing.createdAt)) {
        latestByType[analysis.analysisType] = analysis;
      }
    });
    
    return Object.values(latestByType);
  };

  const latestAnalyses = getLatestAnalyses();

  // DEFINE THE DESIRED ORDER
  const DESIRED_ORDER = [
    AnalysisType.GITHUB,
    AnalysisType.LINKEDIN,
    AnalysisType.RESUME
  ];

  // SORT THE ARRAY
  const sortedLatestAnalyses = latestAnalyses.sort((a, b) => {
    const indexA = DESIRED_ORDER.indexOf(a.analysisType);
    const indexB = DESIRED_ORDER.indexOf(b.analysisType);
    return indexA - indexB;
  });

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-4">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-12 h-12 text-purple-400" />
              </motion.div>
              <div>
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                  NextStep AI
                </h1>
                <p className="text-gray-400 mt-1">Welcome back, {user?.fullName}!</p>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              className="btn-secondary py-2 px-4 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </motion.div>

        {/* Profile Submission Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <ProfileSubmission onAnalysisComplete={handleAnalysisComplete} />
        </motion.div>

        {/* Analysis Results Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-8">
            <BarChart className="w-8 h-8 text-purple-400" />
            <h2 className="text-3xl md:text-4xl font-bold">Latest Scores</h2>
          </div>
          
          {loading ? (
            <div className="glass-card p-16 flex justify-center">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : latestAnalyses.length === 0 ? (
            <div className="glass-card p-16 text-center">
              <BarChart className="w-20 h-20 mx-auto mb-6 text-gray-500" />
              <h3 className="text-2xl font-bold mb-3">No Analysis Yet</h3>
              <p className="text-gray-400 text-lg">Submit your profiles above to get started with AI-powered insights</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {sortedLatestAnalyses.map((analysis) => (
                <CircularProgress key={analysis.id} analysis={analysis} />
              ))}
            </div>
          )}
        </motion.div>

        {/* Analytics Section */}
        {!loading && analyses.length > 0 && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-12"
            >
              <ComparisonChart analyses={analyses} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <ProgressionTrend analyses={analyses} />
            </motion.div>
          </>
        )}
      </div>

      <ChatInterface />
    </div>
  );
}