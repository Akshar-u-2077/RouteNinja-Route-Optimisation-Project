export const up = async (knex) => {
  await knex.schema.withSchema('workspace').alterTable('saved_routes', (table) => {
    table.string('source_module', 50);
    table.string('source_type', 50);
    table.uuid('source_route_id');
    table.uuid('simulation_id');
    table.jsonb('route_sequence').defaultTo('[]');
    table.jsonb('geometry');
    table.jsonb('metrics_snapshot').defaultTo('{}');
  });

  await knex.schema.withSchema('geospatial').alterTable('matrices', (table) => {
    table.uuid('location_set_id');
    table.string('profile', 50).defaultTo('driving');
    table.string('status', 50).defaultTo('completed');
  });

  await knex.schema.withSchema('optimization').alterTable('optimization_runs', (table) => {
    table.string('depot_id', 255);
    table.uuid('location_set_id');
    table.uuid('matrix_id');
    table.string('status', 50).defaultTo('completed');
    table.jsonb('metrics').defaultTo('{}');
  });

  const hasStoredRoutes = await knex.schema.withSchema('intelligence').hasTable('stored_routes');
  if (!hasStoredRoutes) {
    await knex.schema.withSchema('intelligence').createTable('stored_routes', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('run_id');
      table.uuid('location_set_id');
      table.uuid('simulation_id');
      table.string('source_type', 50).notNullable().defaultTo('alternative');
      table.string('name', 255).notNullable();
      table.string('algorithm', 100).notNullable();
      table.jsonb('route_sequence').notNullable().defaultTo('[]');
      table.jsonb('locations').notNullable().defaultTo('[]');
      table.jsonb('geometry');
      table.jsonb('metrics').notNullable().defaultTo('{}');
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    });
  }
};

export const down = async (knex) => {
  await knex.schema.withSchema('intelligence').dropTableIfExists('stored_routes');

  await knex.schema.withSchema('optimization').alterTable('optimization_runs', (table) => {
    table.dropColumn('depot_id');
    table.dropColumn('location_set_id');
    table.dropColumn('matrix_id');
    table.dropColumn('status');
    table.dropColumn('metrics');
  });

  await knex.schema.withSchema('geospatial').alterTable('matrices', (table) => {
    table.dropColumn('location_set_id');
    table.dropColumn('profile');
    table.dropColumn('status');
  });

  await knex.schema.withSchema('workspace').alterTable('saved_routes', (table) => {
    table.dropColumn('source_module');
    table.dropColumn('source_type');
    table.dropColumn('source_route_id');
    table.dropColumn('simulation_id');
    table.dropColumn('route_sequence');
    table.dropColumn('geometry');
    table.dropColumn('metrics_snapshot');
  });
};
