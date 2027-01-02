/**
 * Going home, in plain words (the user, 2027-01-01: "head to port" and "head out to sea" both end the mission): one order, whichever way it is said. Each form reads the whole clause,
 * with "the" dropped. "Port" is a side of the ship too: only "head to port" and the ways of saying it that can mean nothing but the harbour are here, and "ten degrees to port",
 * "turn to port" and "hard to port" are left to the helm. What is done about it is the session's (cli/going-home.ts).
 */
const HOME = "(?:port|home|harbour|rendezvous|ushant|admiral|flag|fleet|plymouth|england)";
const LEAD = "(?:(?:right|ok|okay|well|very well|all right|now|then|so|yes|aye|please) )*(?:(?:let ?'?s|let us|we ?'?ll|we will|we shall|we ?'?re|we are|i ?'?ll|i want to|i'd like to|i want us to|(?:it ?'?s |it is )?time to|(?:can|shall|may|could) we) )?";
const SHIP = "(?: (?:us|her|ship))?";
const TAIL = "(?: (?:now|then|please|again|at once|directly|all of us))*";
const whole = (form: string) => new RegExp(`^${LEAD}(?:${form})${TAIL}$`);

const GOING_HOME = [
  whole(`(?:make|steer|stand|bear up|shape (?:a )?course|head|heading|run|sail|turn|set (?:a |our )?course|lay (?:a |our )?course)${SHIP}(?: back)? (?:for|towards?) ${HOME}`),
  whole(`(?:make|steer|stand|bear up|shape (?:a )?course|set (?:a |our )?course|lay (?:a |our )?course) to ${HOME.replace("port|", "")}`),
  whole(`(?:head|heading)${SHIP}(?: back)? to ${HOME}`),
  whole(`(?:make|set|crowd|clap on) (?:all )?sail (?:for|to|towards?) ${HOME}`),
  whole(`(?:go|going|sail|head|heading|steer|put|run|come|get|take|bring|carry|return|returning)${SHIP} back (?:to|in to|into|for) ${HOME}`),
  whole(`(?:rejoin|return to|returning to|back to) ${HOME}`),
  whole("(?:put|go|run|sail|head|steer|stand|take|bring|carry)(?: (?:us|her|ship))?(?: back)? (?:in to|into) (?:port|harbour|plymouth)"),
  // "Port" is a side too, so only home and its names here: "take us to Plymouth", "let's go home".
  whole("(?:(?:take|bring|carry|get) (?:us|her|ship)|go|going|head|heading|steer|sail|run|return|put back)(?: back)?(?: (?:in|to|into|for))* (?:home|plymouth|england)"),
  new RegExp(`^(?:gather|collect|take|round up) (?:up )?(?:our |my )?(?:prizes?|them) and (?:make(?: sail)?|steer|stand|head|set (?:a )?course|sail) (?:for|to|towards?) ${HOME}$`),
  new RegExp(`^(?:let|leave) (?:rest|others|merchants|convoy) (?:go|be)(?: and (?:make(?: sail)?|steer|stand|head) (?:for|to|towards?) ${HOME})?$`),
  /^that (?:will|ll|ill) do (?:for (?:today|day|now)|today)$/,
  whole("call it a day"),
  /^(?:we(?: re| are)? done (?:for (?:today|day)|here)|that s enough for (?:today|one day)|enough for (?:today|one day))$/,
  whole("(?:end|finish|conclude) (?:our |this )?(?:mission|day|level|cruise|day ?'?s (?:work|business))"),
];

/** Whether a clause, "the" dropped, is the order to go home. */
export const goesHome = (said: string): boolean => GOING_HOME.some((f) => f.test(said));
/** Those forms of it that a landsman's "to port" would take for a turn. */
export const HEADS_TO_PORT = /^head (?:(?:her|us|the ship|back) )*to port$/;
