export interface UiCopy {
  appName: string;
  nav: {
    today: string;
    workout: string;
    scan: string;
    history: string;
    settings: string;
  };
  common: {
    loading: string;
    retry: string;
    save: string;
    saving: string;
    cancel: string;
    close: string;
    speak: string;
    stop: string;
    gym: string;
    home: string;
    fallbackBanner: string;
  };
  today: {
    heading: string;
    subtitlePrefix: string;
    subtitleDefault: string;
    whereTraining: string;
    scanEditGear: string;
    homeGearLabel: string;
    gymGearLabel: string;
    howMuchTime: string;
    timeHelper: string;
    anyPain: string;
    painPlaceholder: string;
    offlineSafetyNote: string;
    buildPlanBtn: string;
    buildingPlanBtn: string;
    openActiveBtn: string;
    resumeTitle: string;
    resumeBtn: string;
    discardBtn: string;
  };
  workout: {
    noActiveTitle: string;
    noActiveDesc: string;
    goTodayBtn: string;
    pauseBtn: string;
    stopBtn: string;
    warmupLabel: string;
    cameraBtn: string;
    swapBtn: string;
    weightLabel: string;
    repsLabel: string;
    logSetBtn: string;
    voiceSectionTitle: string;
    voicePlaceholder: string;
    parseCommandBtn: string;
    finishBtn: string;
    confirmSetTitle: string;
    confirmSaveBtn: string;
  };
  scan: {
    heading: string;
    formTab: string;
    equipmentTab: string;
    exerciseLabel: string;
    startCamera: string;
    stopCamera: string;
    saveAsSet: string;
    uploadTitle: string;
    choosePhoto: string;
    analyzingPhoto: string;
    saveEquipmentBtn: string;
  };
  history: {
    heading: string;
    noWorkoutsTitle: string;
    noWorkoutsDesc: string;
    goTodayBtn: string;
    recommendationTitle: string;
    setsChartTitle: string;
  };
  settings: {
    heading: string;
    defaultMode: string;
    gymEquipment: string;
    homeEquipment: string;
    nothingBodyweight: string;
    languageLabel: string;
    goalLabel: string;
    dietLabel: string;
    beginnerMode: string;
    hideCalories: string;
    saveChangesBtn: string;
    signOutBtn: string;
    deleteAccountBtn: string;
  };
  onboarding: {
    heading: string;
    subtitle: string;
    adultQuestion: string;
    yesAdult: string;
    under18: string;
    adultsOnlyTitle: string;
    adultsOnlyBody: string;
    startTrainingBtn: string;
  };
  auth: {
    loginHeading: string;
    loginSubtitle: string;
    signInBtn: string;
    registerHeading: string;
    registerSubtitle: string;
    createAccountBtn: string;
    emailLabel: string;
    passwordLabel: string;
  };
}
