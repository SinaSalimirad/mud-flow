import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { env } from "./config/env";
import { apiDocumentation } from "./config/openapi";
import { httpErrorHandler } from "./lib/errors/http-error-handler";
import { drillStringController } from "./modules/drill-string/drill-string.controller";
import { dailyReportsController } from "./modules/daily-reports/daily-report.controller";
import { hydraulicsController } from "./modules/hydraulics/hydraulics.controller";
import { inventoryController } from "./modules/inventory/inventory.controller";
import { mudPropertyController } from "./modules/mud-properties/mud-property.controller";
import { mudPitController } from "./modules/mud-pits/mud-pit.controller";
import { solidsControlController } from "./modules/solids-control/solids-control.controller";
import { pumpsController } from "./modules/pumps/pump.controller";
import { projectsController } from "./modules/projects/projects.routes";
import { geometryIntervalsController } from "./modules/wellbore/geometry/wellbore-geometry-interval.controller";
import { geometryProgramSectionsController } from "./modules/wellbore/geometry/wellbore-geometry-program-section.controller";
import { surveyStationsController } from "./modules/wellbore/trajectory/wellbore-survey-station.controller";
import { wellsController } from "./modules/wells/well.controller";

// App is built separately from the server start so tests can call it without opening a port.
export const app = new Elysia()
  // The web app runs only in the browser, so it calls the API cross-origin.
  .use(cors({ origin: env.WEB_ORIGIN }))
  .use(httpErrorHandler)
  .use(apiDocumentation)
  .group("/api/v1", (api) =>
    api
      .use(projectsController)
      .use(wellsController)
      .use(geometryIntervalsController)
      .use(geometryProgramSectionsController)
      .use(surveyStationsController)
      .use(drillStringController)
      .use(pumpsController)
      .use(solidsControlController)
      .use(mudPitController)
      .use(mudPropertyController)
      .use(inventoryController)
      .use(hydraulicsController)
      .use(dailyReportsController),
  );

// The web app imports only this type (never the runtime code) so Eden can infer every route.
export type App = typeof app;
