import type { RankingPage } from "../types";
import data from "../../content/guides/coffee-machines.json";

// Source of truth is the JSON file (editable via the Decap CMS admin at /admin).
export const coffeeMachines = data as RankingPage;
