// One wreck can pay only once (Future PDF p. 14), even across roster members.
export const wreckKey = name => name.trim().replace(/\s+/g, ' ').toLowerCase()
