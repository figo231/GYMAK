import { useLocation, useNavigate } from "react-router-dom";
import { tx } from "../../lib/i18n/tx";
import BottomNav from "../../components/layout/BottomNav";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Icon from "../../components/ui/Icons";
import "./notFound.css";

/* A mistyped or dead link used to land on the home screen with no explanation,
   which is how a stale link stays unnoticed. Say what happened and offer the way
   back. */
export default function NotFound() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <>
      <div className="bg-ambient" />
      <div className="app not-found" data-testid="not-found">
        <Card pad className="nf-card">
          <span className="nf-illo"><Icon name="search" size={30} /></span>
          <div className="nf-code" dir="ltr">404</div>
          <h1 className="nf-title">{tx("الصفحة دي مش موجودة")}</h1>
          <p className="nf-text">{tx("يمكن اللينك قديم أو فيه غلطة في الكتابة.")}</p>
          <p className="nf-path" dir="ltr">{pathname}</p>
          <div className="nf-actions">
            <Button block onClick={() => navigate("/")}>{tx("الرئيسية")}</Button>
            <Button variant="ghost" block onClick={() => navigate(-1)}>{tx("رجوع للصفحة اللي قبلها")}</Button>
          </div>
        </Card>
      </div>
      <BottomNav />
    </>
  );
}
