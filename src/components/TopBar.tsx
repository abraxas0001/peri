import { useContext } from "react";
import { IonButton, IonButtons, IonIcon, IonMenuButton } from "@ionic/react";
import { menuOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { ThemeContext } from "../state/Context";
import { configuration } from "../data/AppConfiguration";
import { ProfileSwitcher } from "./ProfileSwitcher";
import "./TopBar.css";

interface TopBarProps {
  needUpdate: boolean;
}

// A single-row top bar: menu button, profile switcher, and Home/Details nav all
// on one line. Routing is still handled by IonTabs (hidden bar) in App.tsx; here
// the Home/Details buttons navigate via routerLink and highlight by URL.
export const TopBar = ({ needUpdate }: TopBarProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const location = useLocation();
  const isDetails = location.pathname.includes("peri-details");

  return (
    <div className={`topbar topbar-${theme}`}>
      <IonButtons className="topbar-menu">
        <IonMenuButton autoHide={false}>
          <IonIcon
            color={`dark-${theme}`}
            icon={menuOutline}
            size="large"
          />
        </IonMenuButton>
        {needUpdate && (
          <span
            className="topbar-badge"
            style={{
              backgroundColor: `var(--ion-color-opposite-${theme})`,
            }}
          />
        )}
      </IonButtons>

      <div className="topbar-mid">
        {configuration.features.auth && <ProfileSwitcher />}
      </div>

      <div className="topbar-nav">
        <IonButton
          routerLink="/peri/"
          routerDirection="root"
          mode="md"
          className={`topbar-tab ${theme}${isDetails ? "" : " topbar-tab-active"}`}
        >
          {t("Home")}
        </IonButton>
        <IonButton
          routerLink="/peri-details/"
          routerDirection="root"
          mode="md"
          className={`topbar-tab ${theme}${isDetails ? " topbar-tab-active" : ""}`}
        >
          {t("Details")}
        </IonButton>
      </div>
    </div>
  );
};
