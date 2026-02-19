-- First, delete contact requests that reference duplicate experts
DELETE FROM "contact_requests"
WHERE expert_id IN (
  SELECT id FROM "experts"
  WHERE id NOT IN (
    SELECT DISTINCT ON (email) id
    FROM "experts"
    WHERE email IS NOT NULL
    ORDER BY email, id
  )
);

-- Then, delete duplicate experts keeping only the first one for each email
DELETE FROM "experts"
WHERE id NOT IN (
  SELECT DISTINCT ON (email) id
  FROM "experts"
  WHERE email IS NOT NULL
  ORDER BY email, id
);

-- Now add the unique constraint
ALTER TABLE "experts" ADD CONSTRAINT "experts_email_unique" UNIQUE("email");