import { backfillListingCopy, } from "../src/server/translate-listing";
import { translationConfigured } from "../src/server/listing-copy";

async function main() {
  if (!translationConfigured()) {
    console.log("Translation provider is not configured. No listing text was changed.");
    return;
  }
  const result = await backfillListingCopy(20);
  console.log(result);
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});
