import { lazy as reactLazy,createElement } from "react";
import OtaRouteReady from "./components/OtaRouteReady";
const lazy=(load)=>reactLazy(async()=>{const m=await load();return {...m,default:(props)=>createElement(OtaRouteReady,null,createElement(m.default,props))};});
import { Navigate, createBrowserRouter } from "react-router-dom";
import TabShell from "./components/layout/TabShell";
import DetailShell, { ChatShell } from "./components/layout/DetailShell";
import RouteError from "./components/RouteError";
import ProtectedRoute from "./components/ProtectedRoute";

const Friends = lazy(() => import("./pages/Friends/Friends"));
const WorkoutPlayer = lazy(() => import("./pages/Workout/WorkoutPlayer"));
const ChatProfile = lazy(() => import("./pages/Profile/ChatProfile"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));

const Exercises = lazy(() => import("./pages/Exercises/Exercises"));
const ExercisePicker = lazy(() => import("./pages/Exercises/ExercisePicker"));
const HiddenExercises = lazy(() => import("./pages/Exercises/HiddenExercises"));
const Stats = lazy(() => import("./pages/Stats/Stats"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const ExerciseDetail = lazy(() => import("./pages/ExerciseDetail/ExerciseDetail"));
const Measurements = lazy(() => import("./pages/Measurements/Measurements"));
const Achievements = lazy(() => import("./pages/Achievements/Achievements"));
const Photos = lazy(() => import("./pages/Photos/Photos"));
const Programs = lazy(() => import("./pages/Programs/Programs"));
const StarterSetup = lazy(() => import("./pages/Programs/StarterSetup"));
const History = lazy(() => import("./pages/History/History"));
const AiCoach = lazy(() => import("./pages/AiCoach/AiCoach"));

const AuthShell = lazy(() => import("./pages/Auth/AuthShell"));
const Login = lazy(() => import("./pages/Auth/Login"));
const Register = lazy(() => import("./pages/Auth/Register"));
const ForgotPassword = lazy(() => import("./pages/Auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/Auth/ResetPassword"));
const Account = lazy(() => import("./pages/Auth/Account"));
const OwnerPanel = lazy(() => import("./pages/Owner/OwnerPanel"));
import TourPage from "./pages/TourPage";
import Preview from "./pages/Preview/Preview";
import PublicLibrary from "./pages/Public/PublicLibrary";
import PublicUpdates from "./pages/Public/PublicUpdates";
import ScienceLibrary from "./pages/Science/ScienceLibrary";
import WhatsNew from "./pages/WhatsNew/WhatsNew";
const Warmup = lazy(() => import("./pages/Help/Warmup"));
const Notifications = lazy(() => import("./pages/Profile/Notifications"));
const Admin = lazy(() => import("./pages/Admin/Admin"));
const Backups = lazy(() => import("./pages/Profile/Backups"));
const Strength = lazy(() => import("./pages/Stats/Strength"));
const Supplements = lazy(() => import("./pages/Help/Supplements"));
const Help = lazy(() => import("./pages/Help/Help"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const MealPlan = lazy(() => import("./pages/Food/MealPlan"));
const PrivateChat = lazy(() => import("./pages/PrivateChat/PrivateChat"));
const Professionals = lazy(() => import("./pages/Professionals/Professionals"));
const Supersets = lazy(() => import("./pages/Programs/Supersets"));
const Food = lazy(() => import("./pages/Food/Food"));
const FoodSwaps = lazy(() => import("./pages/Food/FoodSwaps"));
const WeeklyCheckIn = lazy(() => import("./pages/FollowUp/WeeklyCheckIn"));
const Coach = lazy(() => import("./pages/Coach/Coach"));
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));
const RestDay = lazy(() => import("./pages/Rest/RestDay"));

export const router = createBrowserRouter([
  { path: "/sign-in", element: <Navigate to="/auth/login" replace /> },
  { path: "/login", element: <Navigate to="/auth/login" replace /> },
  // Guessed and old addresses: the Progress tab lives at /stats and the weight
  // goal and height fields live on the profile, so send people there instead of
  // dropping them on the not-found screen.
  { path: "/progress", element: <Navigate to="/stats" replace /> },
  { path: "/goal", element: <Navigate to="/profile?focus=goal" replace /> },
  { path: "/target", element: <Navigate to="/profile?focus=goal" replace /> },
  { path: "/preview", element: <Preview /> }, // public, read-only: no account needed
  { path: "/library", element: <PublicLibrary /> }, // public, read-only promo page
  { path: "/updates", element: <PublicUpdates /> }, // public, read-only promo page
  { path: "/welcome", element: <Navigate to={/^[a-z0-9-]{1,80}$/.test(new URLSearchParams(window.location.search).get("p") || "") ? "/programs?p=" + encodeURIComponent(new URLSearchParams(window.location.search).get("p")) : "/"} replace /> },
  {
    element: <ProtectedRoute><TabShell /></ProtectedRoute>,
    errorElement: <RouteError />,
    children: [
      { path: "/", element: <Dashboard /> },
      { path: "/training", element: <Navigate to="/exercises" replace /> },
      { path: "/exercises", element: <Exercises /> },
      { path: "/exercises/picker", element: <ExercisePicker /> },
      { path: "/exercises/hidden", element: <HiddenExercises /> },
      { path: "/stats", element: <Stats /> },
      { path: "/profile", element: <Profile /> },
      { path: "/food", element: <Food /> },
      { path: "/chat-profile", element: <ProtectedRoute><ChatProfile /></ProtectedRoute> },
      { path: "/chat-profile/:id", element: <ProtectedRoute><ChatProfile /></ProtectedRoute> },
      { path: "/friends", element: <ProtectedRoute><Friends /></ProtectedRoute> },
      { path: "/messages", element: <ProtectedRoute><PrivateChat /></ProtectedRoute> },
      { path: "/professionals", element: <Professionals /> },
      { path: "/tour", element: <TourPage /> },
      { path: "/contact", element: <Contact /> },
      { path: "/help", element: <Help /> },
      { path: "/rest", element: <RestDay /> },
      { path: "/science", element: <ScienceLibrary /> },
      { path: "/whats-new", element: <WhatsNew /> },
      { path: "/backups", element: <Backups /> },
      { path: "/notifications", element: <Notifications /> },
      { path: "/strength", element: <Strength /> },
      { path: "/supplements", element: <Supplements /> },
      { path: "/warmup", element: <Warmup /> },
      { path: "/food-swaps", element: <FoodSwaps /> },
      { path: "/meal-plan", element: <MealPlan /> },
      { path: "/weekly-check-in", element: <WeeklyCheckIn /> },
      { path: "/history", element: <History /> },
      { path: "/measurements", element: <Measurements /> },
      { path: "/achievements", element: <Achievements /> },
      { path: "/photos", element: <Photos /> },
      { path: "/supersets", element: <Supersets /> },
      { path: "/programs", element: <Programs /> },
      { path: "/programs/setup", element: <StarterSetup /> },
    ],
  },
  {
    element: <ProtectedRoute><DetailShell /></ProtectedRoute>,
    errorElement: <RouteError />,
    children: [
      { path: "/workout", element: <WorkoutPlayer /> },
      { path: "/exercise/:id", element: <ExerciseDetail /> },
      { path: "/account", element: <ProtectedRoute><Account /></ProtectedRoute> },
      { path: "/coach", element: <ProtectedRoute><Coach /></ProtectedRoute> },
      { path: "/messages/:threadId", element: <ProtectedRoute><PrivateChat /></ProtectedRoute> },
      { path: "/admin", element: <ProtectedRoute><Admin /></ProtectedRoute> },
      { path: "/owner", element: <ProtectedRoute><OwnerPanel /></ProtectedRoute> },
    ],
  },
  {
    element: <ProtectedRoute><ChatShell /></ProtectedRoute>,
    errorElement: <RouteError />,
    children: [
      { path: "/ai-coach", element: <AiCoach /> },
    ],
  },
  { path: "*", element: <NotFound /> }, // a real "not found" screen, never a silent redirect home
  {
    element: <AuthShell />,
    errorElement: <RouteError />,
    children: [
      { path: "/auth/login", element: <Login /> },
      { path: "/auth/register", element: <Register /> },
      { path: "/auth/forgot-password", element: <ForgotPassword /> },
      { path: "/auth/reset-password", element: <ResetPassword /> },
    ],
  },
]);
