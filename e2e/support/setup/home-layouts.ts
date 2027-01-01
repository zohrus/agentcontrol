import {
  homeHasAFolderThatLooksLikeARepo,
  homeHasALink,
  homeHasALinkedWorktree,
  homeHasAPlainFolder,
} from "./home-folder.ts";

/** Repositories in several usual places, nested, a linked worktree, and one repository inside another. */
export async function homeWithRepositoriesInTheUsualPlaces(home: string): Promise<void> {
  await homeHasAFolderThatLooksLikeARepo(home, "code/api");
  await homeHasAFolderThatLooksLikeARepo(home, "Developer/clients/acme/web");
  await homeHasAFolderThatLooksLikeARepo(home, "Documents/GitHub/notes");
  await homeHasAFolderThatLooksLikeARepo(home, "dotfiles");
  await homeHasALinkedWorktree(home, "work/feature-branch");
  await homeHasAFolderThatLooksLikeARepo(home, "src/monorepo");
  await homeHasAFolderThatLooksLikeARepo(home, "src/monorepo/vendored/inner");
}

/** Repositories where nobody keeps their own work: dependencies, build output, hidden, too deep, linked. */
export async function homeWithRepositoriesInPlacesToSkip(home: string): Promise<void> {
  await homeHasAFolderThatLooksLikeARepo(home, "code/app/node_modules/dep");
  await homeHasAFolderThatLooksLikeARepo(home, "code/dist/copy");
  await homeHasAFolderThatLooksLikeARepo(home, "code/.hidden/secret");
  await homeHasAFolderThatLooksLikeARepo(home, "Library/Caches/clone");
  await homeHasAFolderThatLooksLikeARepo(home, "Downloads/clone");
  await homeHasAFolderThatLooksLikeARepo(home, "code/a/b/c/d/too-deep");
  await homeHasAFolderThatLooksLikeARepo(home, "random/place/repo");
  await homeHasAPlainFolder(home, "outside/linked-target");
  await homeHasAFolderThatLooksLikeARepo(home, "outside/linked-target/inside");
  await homeHasALink(home, { path: "code/linked", target: `${home}/outside/linked-target` });
}
