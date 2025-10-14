| schema   | table             | trigger_name                            | events         | action_timing | action_statement                                           |
| -------- | ----------------- | --------------------------------------- | -------------- | ------------- | ---------------------------------------------------------- |
| auth     | users             | on_auth_user_created                    | INSERT         | AFTER         | EXECUTE FUNCTION handle_new_user()                         |
| kantoor  | rate_cards        | update_kantoor_rate_cards_updated_at    | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| kantoor  | saved_emails      | update_kantoor_saved_emails_updated_at  | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| kantoor  | weekly_statements | calculate_statement_btw_trigger         | INSERT, UPDATE | BEFORE        | EXECUTE FUNCTION kantoor.calculate_statement_btw()         |
| kantoor  | weekly_statements | update_kantoor_statements_updated_at    | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| kantoor  | zzp_invoices      | calculate_invoice_btw_trigger           | INSERT, UPDATE | BEFORE        | EXECUTE FUNCTION kantoor.calculate_invoice_btw()           |
| kantoor  | zzp_invoices      | update_kantoor_zzp_invoices_updated_at  | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | clients           | update_clients_updated_at               | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | locations         | update_locations_updated_at             | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | machine_usage     | update_machine_usage_updated_at         | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | machines          | update_machines_updated_at              | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | overtime_hours    | trg_overtime_hours_set_timestamp        | UPDATE         | BEFORE        | EXECUTE FUNCTION set_timestamp_updated_at()                |
| public   | profiles          | update_profiles_updated_at              | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | projects          | update_projects_updated_at              | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | rate_cards        | update_rate_cards_updated_at            | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | saved_emails      | update_saved_emails_timestamp           | UPDATE         | BEFORE        | EXECUTE FUNCTION update_saved_emails_updated_at()          |
| public   | staff             | update_staff_updated_at                 | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | timesheet_entries | update_entries_updated_at               | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| public   | timesheets        | trg_timesheets_set_foreman              | INSERT         | BEFORE        | EXECUTE FUNCTION timesheets_set_foreman()                  |
| public   | timesheets        | update_timesheets_updated_at            | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| realtime | subscription      | tr_check_filters                        | INSERT, UPDATE | BEFORE        | EXECUTE FUNCTION realtime.subscription_check_filters()     |
| storage  | buckets           | enforce_bucket_name_length_trigger      | INSERT, UPDATE | BEFORE        | EXECUTE FUNCTION storage.enforce_bucket_name_length()      |
| storage  | objects           | objects_delete_delete_prefix            | DELETE         | AFTER         | EXECUTE FUNCTION storage.delete_prefix_hierarchy_trigger() |
| storage  | objects           | objects_insert_create_prefix            | INSERT         | BEFORE        | EXECUTE FUNCTION storage.objects_insert_prefix_trigger()   |
| storage  | objects           | objects_update_create_prefix            | UPDATE         | BEFORE        | EXECUTE FUNCTION storage.objects_update_prefix_trigger()   |
| storage  | objects           | update_objects_updated_at               | UPDATE         | BEFORE        | EXECUTE FUNCTION storage.update_updated_at_column()        |
| storage  | prefixes          | prefixes_create_hierarchy               | INSERT         | BEFORE        | EXECUTE FUNCTION storage.prefixes_insert_trigger()         |
| storage  | prefixes          | prefixes_delete_hierarchy               | DELETE         | AFTER         | EXECUTE FUNCTION storage.delete_prefix_hierarchy_trigger() |
| voorman  | machine_usage     | update_voorman_machine_usage_updated_at | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| voorman  | overtime_hours    | update_voorman_overtime_updated_at      | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| voorman  | timesheet_entries | update_voorman_entries_updated_at       | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |
| voorman  | timesheets        | update_voorman_timesheets_updated_at    | UPDATE         | BEFORE        | EXECUTE FUNCTION update_updated_at_column()                |