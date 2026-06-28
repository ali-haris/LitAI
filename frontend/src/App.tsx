import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';
import { Pending } from './pages/auth/Pending';
import { Rejected } from './pages/auth/Rejected';
import { ProtectedRoute } from './components/ProtectedRoute';
import { TopicsList } from './pages/teacher/TopicsList';
import { TopicDetail } from './pages/teacher/TopicDetail';
import { QuizCreate } from './pages/teacher/QuizCreate';
import { StudentsList } from './pages/teacher/StudentsList';
import { StudentDetail } from './pages/teacher/StudentDetail';
import { TeacherLayout } from './components/layouts/TeacherLayout';
import { TeacherDashboard } from './pages/teacher/Dashboard';
import { QuizDetail } from './pages/teacher/QuizDetail';
import { ProfileSettings } from './pages/teacher/ProfileSettings';

import { StudentLayout } from './components/layouts/StudentLayout';
import { QuizzesList } from './pages/student/QuizzesList';
import { QuizStart } from './pages/student/QuizStart';
import { QuizWindow } from './pages/student/QuizWindow';
import { QuizResult } from './pages/student/QuizResult';

import { Landing } from './pages/Landing';
import { StudentDashboard } from './pages/student/Dashboard';
import { PromptLab } from './pages/student/PromptLab';
import { Progress } from './pages/student/Progress';

// Placeholder Components for now
const NotFound = () => <div className="p-8">404 - Not Found</div>;

function App() {
  return (
    <ToastProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Status Routes (technically protected but we handle logic inside or via ProtectedRoute) */}
          <Route 
            path="/pending" 
            element={
              <ProtectedRoute requireRole="student" requireStatus="pending">
                <Pending />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/rejected" 
            element={
              <ProtectedRoute requireRole="student" requireStatus="rejected">
                <Rejected />
              </ProtectedRoute>
            } 
          />

          {/* Teacher Routes */}
          <Route element={<TeacherLayout />}>
            <Route 
              path="/teacher/dashboard" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <TeacherDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/topics" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <TopicsList />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/topics/:topicId" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <TopicDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/topics/:topicId/quiz/new" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <QuizCreate />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/topics/:topicId/quiz/:quizId" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <QuizDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/students" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <StudentsList />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/students/:studentId" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <StudentDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teacher/profile" 
              element={
                <ProtectedRoute requireRole="teacher">
                  <ProfileSettings />
                </ProtectedRoute>
              } 
            />
          </Route>
          
          {/* Student Routes */}
          {/* Immersive Full Screen Routes (No Nav Layout) */}
          <Route 
            path="/student/quiz/:quizId" 
            element={
              <ProtectedRoute requireRole="student">
                <QuizWindow />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/student/quiz/:quizId/result" 
            element={
              <ProtectedRoute requireRole="student">
                <QuizResult />
              </ProtectedRoute>
            } 
          />

          {/* Student Routes with Bottom Navigation */}
          <Route element={<StudentLayout />}>
            <Route 
              path="/student/dashboard" 
              element={
                <ProtectedRoute requireRole="student">
                  <StudentDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/quizzes" 
              element={
                <ProtectedRoute requireRole="student">
                  <QuizzesList />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/quiz/:quizId/start" 
              element={
                <ProtectedRoute requireRole="student">
                  <QuizStart />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/prompt-lab" 
              element={
                <ProtectedRoute requireRole="student">
                  <PromptLab />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/student/progress" 
              element={
                <ProtectedRoute requireRole="student">
                  <Progress />
                </ProtectedRoute>
              } 
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
