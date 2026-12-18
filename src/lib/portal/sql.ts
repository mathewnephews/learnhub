import { getTableName, sql, type Column } from "drizzle-orm";

/**
 * A column written as "table"."column". Drizzle leaves columns unqualified in queries without
 * joins, which makes correlated subqueries (count of offers per provider, ...) ambiguous.
 */
export const col = (c: Column) => sql.raw(`"${getTableName(c.table)}"."${c.name}"`);
