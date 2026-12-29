import * as memoryUsersData from "../memory/gamer-users-mem.mjs";
import * as memoryListsData from "../memory/gamer-lists-mem.mjs";
import * as memoryGamesData from "../memory/rawg-games-data.mjs";

await Promise.all([
  memoryUsersData.loadUsersFromFileSystem(),
  memoryListsData.loadListsFromFileSystem(),
  memoryGamesData.loadGamesFromFileSystem(),
]);

console.log("All data loaded to memory");

process.on("exit", () => {
  memoryListsData.saveListsToFileSystem();
  memoryUsersData.saveUsersToFileSystem();
  memoryGamesData.saveGamesToFileSystem();
  console.log("Data saved.\nServer closed");
});

process.on("SIGINT",  () => process.exit(0)); // Ctrl+C
process.on("SIGTERM", () => process.exit(0)); // kill

export default {
  lists: memoryListsData,
  users: memoryUsersData,
  games: memoryGamesData,
};
