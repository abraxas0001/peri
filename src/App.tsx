import { useContext, useEffect, useState } from "react";
import { Redirect, Route } from "react-router-dom";
import {
  IonApp,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact,
  IonHeader,
  IonContent,
} from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { useTranslation } from "react-i18next";
import TabHome from "./pages/TabHome";
import TabDetails from "./pages/TabDetails";
import "./App.css";

/* Core CSS required for Ionic components to work properly */
import "@ionic/react/css/core.css";

/* Basic CSS for apps built with Ionic */
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";

/* Optional CSS utils that can be commented out */
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

/* Theme variables */
import "./theme/variables.css";

import { ThemeContext } from "./state/Context";
import { Menu } from "./modals/Menu";
import { TopBar } from "./components/TopBar";
import { isNewVersionAvailable } from "./data/AppVersion";
import { configuration } from "./data/AppConfiguration";

setupIonicReact();

// The authenticated app shell. Data/theme/profile providers wrap this component
// (see main.tsx); App only consumes contexts so it renders fine in tests too.
const App = () => {
  const theme = useContext(ThemeContext).theme;
  const { t } = useTranslation();
  const [needUpdate, setNeedUpdate] = useState(false);

  useEffect(() => {
    if (!configuration.features.useCustomVersionUpdate) {
      return;
    }

    isNewVersionAvailable()
      .then((newVersionAvailable) => {
        if (newVersionAvailable) {
          setNeedUpdate(true);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  return (
    <IonApp>
      <Menu contentId="main-content" />
      <IonReactRouter>
        <IonHeader
          class="ion-no-border"
          style={{
            backgroundColor: `var(--ion-color-background-${theme})`,
          }}
        >
          <div
            id="top-space"
            className={theme}
            style={{
              background: `var(--ion-color-transparent-${theme})`,
            }}
          />
          <TopBar needUpdate={needUpdate} />
        </IonHeader>

        <IonContent
          id="main-content"
          color={`background-${theme}`}
        >
          <IonTabs>
            <IonRouterOutlet>
              <Route
                exact
                path="/peri/"
              >
                <TabHome />
              </Route>

              <Route
                exact
                path="/peri-details/"
              >
                <TabDetails />
              </Route>

              <Route
                exact
                path="/"
              >
                <Redirect to="/peri/" />
              </Route>
            </IonRouterOutlet>

            {/* IonTabs still drives routing; the visible nav lives in <TopBar>,
                so this tab bar is kept only for routing and hidden. */}
            <IonTabBar
              slot="top"
              style={{ display: "none" }}
            >
              <IonTabButton
                tab="home"
                href="/peri/"
              >
                <IonLabel>{t("Home")}</IonLabel>
              </IonTabButton>
              <IonTabButton
                tab="details"
                href="/peri-details/"
              >
                <IonLabel>{t("Details")}</IonLabel>
              </IonTabButton>
            </IonTabBar>
          </IonTabs>
        </IonContent>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
