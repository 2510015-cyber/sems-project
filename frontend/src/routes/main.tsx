import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import Dashboard from '../pages/Dashboard'
import Login from '../pages/Login'
import Register from '../pages/Register'
import ForgotPassword from '../pages/ForgotPassword'
import Profile from '../pages/Profile'
import QuizDashboard from '../pages/QuizDashboard'
import QuizCreator from '../pages/QuizCreator'
import StudentExams from '../pages/StudentExams'
import ExamInterface from '../pages/ExamInterface'
import ExamReview from '../pages/ExamReview'
import ProtectedRoute from '../components/ProtectedRoute'
import '../index.css'

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPassword />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: '/',
        element: <Dashboard />,
      },
      {
        path: '/profile',
        element: <Profile />,
      },
      {
        path: '/exams',
        element: <StudentExams />,
      },
      {
        path: '/settings',
        element: <div className="p-4 bg-white rounded-lg shadow">Settings (Placeholder)</div>,
      },
      {
        path: '/quizzes',
        element: <QuizDashboard />,
      },
      {
        path: '/quizzes/create',
        element: <QuizCreator />,
      },
      {
        path: '/quizzes/:id/edit',
        element: <QuizCreator />,
      },
    ],
  },
  {
    path: '/exam/take/:sessionId',
    element: (
      <ProtectedRoute>
        <ExamInterface />
      </ProtectedRoute>
    ),
  },
  {
    path: '/exam/review/:sessionId',
    element: (
      <ProtectedRoute>
        <ExamReview />
      </ProtectedRoute>
    ),
  },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
)
