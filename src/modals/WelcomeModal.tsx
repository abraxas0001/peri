import { useContext } from "react";
import { IonContent, IonLabel, IonModal } from "@ionic/react";
import { useTranslation } from "react-i18next";

import { CyclesContext, ThemeContext } from "../state/Context";
import { CycleSetup } from "../components/CycleSetup";

interface PropsWelcomeModal {
  isOpen: boolean;
  setIsOpen: (newIsOpen: boolean) => void;
}

const Welcome = (props: PropsWelcomeModal) => {
  const updateCycles = useContext(CyclesContext).updateCycles;
  const theme = useContext(ThemeContext).theme;
  const { t } = useTranslation();

  return (
    <IonModal
      isOpen={props.isOpen}
      backdropDismiss={false}
    >
      <IonContent
        className="ion-padding"
        color={`transparent-${theme}`}
      >
        <div style={{ marginTop: "16px", textAlign: "center" }}>
          <img
            src="/assets/icon/icon.svg"
            alt=""
            width={56}
            height={56}
            style={{ borderRadius: "14px" }}
          />
          <div style={{ marginTop: "10px", fontWeight: 700 }}>
            <IonLabel
              color={`dark-${theme}`}
              style={{ fontSize: "26px" }}
              mode="md"
            >
              {t("Welcome to Peri")}
            </IonLabel>
          </div>
          <p
            style={{
              fontSize: "14px",
              color: "var(--ion-color-medium)",
              margin: "6px 0 22px",
            }}
          >
            {t("Let's set up your cycle in a few taps.")}
          </p>
        </div>

        <CycleSetup
          theme={theme}
          saveLabel={t("Continue")}
          onSave={(cycle) => {
            updateCycles([cycle]);
            props.setIsOpen(false);
          }}
        />
      </IonContent>
    </IonModal>
  );
};

export default Welcome;
