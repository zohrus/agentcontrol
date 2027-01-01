import { afterEach, test } from "bun:test";
import {
  expectDiscoveryCutShortAt,
  expectExactlyTheseRepositoriesFound,
  expectNewestRepositoryFirst,
  expectOnlyThisRepositoryKnown,
  expectRepositoriesNamedAfterTheirFolders,
  expectRepositoryRegisteredAt,
} from "../support/expect/discovery-expectations.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import {
  homeHasAFolderThatLooksLikeARepo,
  homeHasManyRepos,
  homeHasARealRepo,
} from "../support/setup/home-folder.ts";
import {
  homeWithRepositoriesInPlacesToSkip,
  homeWithRepositoriesInTheUsualPlaces,
} from "../support/setup/home-layouts.ts";
import { startAppWithLocalWorkspace } from "../support/setup/start-app.ts";

afterEach(cleanUpAfterTest);

const USUAL_PLACES = [
  "code/api",
  "Developer/clients/acme/web",
  "Documents/GitHub/notes",
  "dotfiles",
  "work/feature-branch",
  "src/monorepo",
];

test("discovery finds repositories in the usual places, however deeply nested, and stops at each one", async () => {
  // ********************************************************************
  // ** GIVEN a home folder with repositories in several usual places, a linked worktree,
  // ** and a repository that holds another repository
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  await homeWithRepositoriesInTheUsualPlaces(app.homeDir);

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN each repository is found once, named after its folder, and the inner one is not
  // ********************************************************************
  expectExactlyTheseRepositoriesFound(found, { home: app.homeDir, repos: USUAL_PLACES });
  expectRepositoriesNamedAfterTheirFolders(found);
});

test("discovery skips dependency folders, build output, hidden folders, places too deep and links", async () => {
  // ********************************************************************
  // ** GIVEN a home folder where repositories also sit in places that are not the user's own work
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/mine");
  await homeWithRepositoriesInPlacesToSkip(app.homeDir);

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN only the user's own repository is found
  // ********************************************************************
  expectExactlyTheseRepositoriesFound(found, { home: app.homeDir, repos: ["code/mine"] });
});

test("discovery stops at 500 repositories and says it was cut short", async () => {
  // ********************************************************************
  // ** GIVEN a home folder with 501 repositories
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  await homeHasManyRepos(app.homeDir, 501);

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN 500 are reported and the search says it did not finish
  // ********************************************************************
  expectDiscoveryCutShortAt(found, 500);
});

test("discovery marks the repositories the app already knows and lists the newest first", async () => {
  // ********************************************************************
  // ** GIVEN a repository in the home folder that the user has already added, and a new one
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  const known = await homeHasARealRepo(app.homeDir, "code/used");
  await app.sdk.repos.add(known);
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/fresh");

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN only the added one is marked known, and the list comes newest first
  // ********************************************************************
  expectOnlyThisRepositoryKnown(found, known);
  expectNewestRepositoryFirst(found);
});

test("a repository can be added by a path that starts with the home folder's short name", async () => {
  // ********************************************************************
  // ** GIVEN a git repository in the home folder
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  const repo = await homeHasARealRepo(app.homeDir, "code/tilde");

  // ********************************************************************
  // ** WHEN the user adds "~/code/tilde"
  // ********************************************************************
  const added = await app.sdk.repos.add("~/code/tilde");

  // ********************************************************************
  // ** THEN the repository is registered under its full path
  // ********************************************************************
  expectRepositoryRegisteredAt(added, repo);
});

test("a repository whose folder is named like build output is still found, and its neighbours are not searched", async () => {
  // ********************************************************************
  // ** GIVEN a repository called build and a build folder that only holds a copy of one
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/build");
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/vendor/copy");

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN the repository named build is found and the copy inside vendor is not
  // ********************************************************************
  expectExactlyTheseRepositoriesFound(found, { home: app.homeDir, repos: ["code/build"] });
});

test("a usual place is searched once, whatever the spelling of its name", async () => {
  // ********************************************************************
  // ** GIVEN a home folder with repositories under both code and Code
  // ********************************************************************
  const app = await startAppWithLocalWorkspace();
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/one");
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "Code/two");

  // ********************************************************************
  // ** WHEN the user looks for repositories
  // ********************************************************************
  const found = await app.user.looksForRepos();

  // ********************************************************************
  // ** THEN each repository is listed exactly once
  // ********************************************************************
  expectExactlyTheseRepositoriesFound(found, {
    home: app.homeDir,
    repos: ["code/one", "Code/two"],
  });
});
