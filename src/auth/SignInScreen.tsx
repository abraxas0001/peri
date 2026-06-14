import { SignIn } from "@clerk/clerk-react";
import { useTranslation } from "react-i18next";

import "./SignInScreen.css";

// Full-screen sign-in shown when account mode is on and the user is signed out.
// Clerk renders the Google OAuth button (configured in the Clerk dashboard).
const SignInScreen = () => {
  const { t } = useTranslation();

  return (
    <div className="signin-screen">
      <div className="signin-hero">
        <img
          className="signin-logo"
          src="/assets/icon/icon.svg"
          alt="Peri"
          width={72}
          height={72}
        />
        <h1 className="signin-title">{t("Welcome to Peri")}</h1>
        <p className="signin-subtitle">
          {t(
            "Track cycles, phases and moods — for you and everyone you care for.",
          )}
        </p>
      </div>
      <SignIn
        appearance={{
          variables: {
            colorPrimary: "#4c3b9d",
            borderRadius: "12px",
          },
        }}
      />
    </div>
  );
};

export default SignInScreen;
