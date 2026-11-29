/*
 * Presidential name list adapted from the Presidential Guessing Game.
 * Copyright (c) 2021 Jonathan M. Hammond
 * MIT License: docs/migrations/presidential-guessing-game/LICENSE
 */

export type President = {
  id: number;
  displayName: string;
  searchName: string;
};

export const PRESIDENTIAL_NAMES = [
  "George Washington",
  "John Adams",
  "Thomas Jefferson",
  "James Madison Jr.",
  "James Monroe",
  "John Quincy Adams",
  "Andrew Jackson",
  "Martin Van Buren",
  "William Henry Harrison",
  "John Tyler",
  "James Knox Polk",
  "Zachary Taylor",
  "Millard Fillmore",
  "Franklin Pierce",
  "James Buchanan Jr.",
  "Abraham Lincoln",
  "Andrew Johnson",
  "Ulysses S. Grant",
  "Rutherford Birchard Hayes",
  "James Abram Garfield",
  "Chester Alan Arthur",
  "Stephen Grover Cleveland",
  "Benjamin Harrison",
  "William McKinley Jr.",
  "Theodore Roosevelt Jr.",
  "William Howard Taft",
  "Thomas Woodrow Wilson",
  "Warren Gamaliel Harding",
  "John Calvin Coolidge Jr.",
  "Herbert Clark Hoover",
  "Franklin Delano Roosevelt",
  "Harry S. Truman",
  "Dwight David Eisenhower",
  "John Fitzgerald Kennedy",
  "Lyndon Baines Johnson",
  "Richard Milhous Nixon",
  "Gerald Rudolph Ford Jr.",
  "James Earl Carter Jr.",
  "Ronald Wilson Reagan",
  "George Herbert Walker Bush",
  "William Jefferson Clinton",
  "George Walker Bush",
  "Barack Hussein Obama II",
  "Donald John Trump",
  "Joseph Robinette Biden Jr.",
] as const;

export function normalizePresidentialName(displayName: string): string {
  return displayName.toLowerCase().replace(/[^a-z]/g, "");
}

export function toPresident(displayName: string, id: number): President {
  return {
    id,
    displayName,
    searchName: normalizePresidentialName(displayName),
  };
}

export const PRESIDENTS: readonly President[] = PRESIDENTIAL_NAMES.map(
  (displayName, id) => toPresident(displayName, id),
);
