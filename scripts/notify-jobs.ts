import { processDueJobs } from "../src/server/notify-jobs";

processDueJobs(50).then((result) => {
  console.info(`notification jobs processed: ${result.processed}`);
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
