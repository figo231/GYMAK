import {Navigate,useLocation} from 'react-router-dom';
import {useAuth} from '../hooks/useAuth';
import GuestImportGate from './GuestImportGate';
import SplashScreen from './SplashScreen';
export default function ProtectedRoute({children}){
 const {user,loading,isPasswordRecovery,guestImport}=useAuth();const location=useLocation();
 // Never an empty screen: while the session is still being read the app shows the
 // brand splash, so a slow or offline session lookup cannot look like a dead app.
 if(loading)return <SplashScreen/>;
 if(!user||isPasswordRecovery)return <Navigate to="/auth/login" state={{from:location.pathname+location.search+location.hash}} replace/>;
 if(guestImport?.status==='ready'&&guestImport.userId!==user.id)return <div className="bg-ambient"/>;
 if(guestImport&&guestImport.status!=='ready')return <GuestImportGate/>;
 return children;
}
