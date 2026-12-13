/**
 * Route map: public pages live outside `Layout`; forum tools use `Layout` + `ProtectedRoute`.
 * Add new `<Route>` entries here, then wire navigation in `Sidebar.jsx` and
 * `Layout.jsx` (`getTitle` / `getSubtitle`) so the shell stays in sync.
 */
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Layout from "./components/Layout/Layout";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import Auth from "./pages/Auth/Auth";
import Dashboard from "./pages/Dashboard/Dashboard";
import Landing from "./pages/Landing/Landing";
<<<<<<< HEAD
import MyQuestions from "./pages/Myquestion/myquestion";
import PostQuestion from "./pages/PostQuestion/PostQuestion";
=======
import MyQuestions from "./pages/MyQuestion/myQuestion";
import QuestionDetail from "./pages/QuestionDetail/QuestionDetail";
import PostQuestion from "./pages/PostQuestion/PostQuestion";
import RagDocuments from "./pages/RagDocuments/RagDocuments";
import About from "./pages/Info/About";
import Privacy from "./pages/Info/Privacy";
import Terms from "./pages/Info/Terms";
import Contact from "./pages/Info/Contact";
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/contact" element={<Contact />} />

<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
          {/* Protected routes with Layout (T-13) */}
          <Route element={<Layout />}>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/questions/ask"
              element={
                <ProtectedRoute>
                  <PostQuestion />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-questions"
              element={
                <ProtectedRoute>
                  <MyQuestions />
                </ProtectedRoute>
              }
            />
            <Route
<<<<<<< HEAD
              path="/question/:id"
              element={
                <ProtectedRoute>
                  <h1>Question Detail Page</h1>
                </ProtectedRoute>
              }
            />
=======
              path="/question/:questionHash"
              element={
                <ProtectedRoute>
                  <QuestionDetail />
                </ProtectedRoute>
              }
            />
            {/*T-24*/}
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
            <Route
              path="/rag-documents"
              element={
                <ProtectedRoute>
<<<<<<< HEAD
                  <h1>RAG Documents Page</h1>
=======
                  <RagDocuments />
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
                </ProtectedRoute>
              }
            />
          </Route>
<<<<<<< HEAD
=======
          {/* Protected routes with Layout */}
          {/*<Route element={<Layout />}>*/}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-questions"
            element={
              <ProtectedRoute>
                <h1>My Questions Page</h1>
              </ProtectedRoute>
            }
          />
          {/*</Routes></Route>*/}
>>>>>>> c97dee2914ff66819d63d91be4c17ce019536865
=======
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
