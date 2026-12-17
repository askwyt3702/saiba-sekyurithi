export default {
  worker: {
    name: "deck-breach",
    compatibilityDate: "2026-12-17",
    assets: {
      notFoundHandling: "single-page-application",
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
};
