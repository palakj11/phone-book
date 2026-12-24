using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using PhonebookApp.Models;

namespace PhonebookApp.Repositories
{
    /// <summary>
    /// ADO.NET implementation of IContactRepository.
    /// All SQL access goes through stored procedures and parameterized commands.
    /// </summary>
    public class ContactRepository : IContactRepository
    {
        private readonly string _connectionString;

        public ContactRepository()
            : this(ConfigurationManager.ConnectionStrings["PhonebookDb"].ConnectionString)
        {
        }

        public ContactRepository(string connectionString)
        {
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                throw new ArgumentException("A valid connection string is required.", "connectionString");
            }

            _connectionString = connectionString;
        }

        public PagedResult<Contact> GetContactsPaged(int pageNumber, int pageSize, string searchTerm)
        {
            if (pageNumber < 1)
            {
                pageNumber = 1;
            }

            if (pageSize < 1)
            {
                pageSize = 10;
            }

            var contacts = new List<Contact>();
            int totalCount = 0;

            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand("dbo.sp_GetContactsPaged", connection))
            {
                command.CommandType = CommandType.StoredProcedure;

                command.Parameters.Add("@PageNumber", SqlDbType.Int).Value = pageNumber;
                command.Parameters.Add("@PageSize", SqlDbType.Int).Value = pageSize;

                var searchParameter = command.Parameters.Add("@SearchTerm", SqlDbType.NVarChar, 255);
                searchParameter.Value = string.IsNullOrWhiteSpace(searchTerm)
                    ? (object)DBNull.Value
                    : searchTerm.Trim();

                var totalCountParameter = command.Parameters.Add("@TotalCount", SqlDbType.Int);
                totalCountParameter.Direction = ParameterDirection.Output;

                connection.Open();

                // First result set: the requested page of rows.
                using (var reader = command.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        contacts.Add(MapContact(reader));
                    }

                    // Second result set: total count (provided by the proc for compatibility).
                    if (reader.NextResult() && reader.Read())
                    {
                        totalCount = Convert.ToInt32(reader["TotalCount"]);
                    }
                }

                // Prefer the OUTPUT parameter when the stored procedure sets it.
                if (totalCountParameter.Value != DBNull.Value)
                {
                    totalCount = Convert.ToInt32(totalCountParameter.Value);
                }
            }

            return new PagedResult<Contact>(contacts, totalCount, pageNumber, pageSize, searchTerm);
        }

        public Contact GetContactById(int id)
        {
            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand("dbo.sp_GetContactById", connection))
            {
                command.CommandType = CommandType.StoredProcedure;
                command.Parameters.Add("@Id", SqlDbType.Int).Value = id;

                connection.Open();
                using (var reader = command.ExecuteReader())
                {
                    if (reader.Read())
                    {
                        return MapContact(reader);
                    }
                }
            }

            return null;
        }

        public int InsertContact(Contact contact)
        {
            if (contact == null)
            {
                throw new ArgumentNullException("contact");
            }

            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand("dbo.sp_InsertContact", connection))
            {
                command.CommandType = CommandType.StoredProcedure;
                AddContactParameters(command, contact);

                var newIdParameter = command.Parameters.Add("@NewId", SqlDbType.Int);
                newIdParameter.Direction = ParameterDirection.Output;

                connection.Open();
                command.ExecuteNonQuery();

                int newId = Convert.ToInt32(newIdParameter.Value);
                contact.Id = newId;
                return newId;
            }
        }

        public void UpdateContact(Contact contact)
        {
            if (contact == null)
            {
                throw new ArgumentNullException("contact");
            }

            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand("dbo.sp_UpdateContact", connection))
            {
                command.CommandType = CommandType.StoredProcedure;
                command.Parameters.Add("@Id", SqlDbType.Int).Value = contact.Id;
                AddContactParameters(command, contact);

                connection.Open();
                command.ExecuteNonQuery();
            }
        }

        public void DeleteContact(int id)
        {
            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand("dbo.sp_DeleteContact", connection))
            {
                command.CommandType = CommandType.StoredProcedure;
                command.Parameters.Add("@Id", SqlDbType.Int).Value = id;

                connection.Open();
                command.ExecuteNonQuery();
            }
        }

        public bool PhoneNumberExists(string phoneNumber, int? excludeId)
        {
            const string sql = @"
                SELECT COUNT(1)
                FROM dbo.Contacts
                WHERE PhoneNumber = @PhoneNumber
                  AND (@ExcludeId IS NULL OR Id <> @ExcludeId);";

            using (var connection = new SqlConnection(_connectionString))
            using (var command = new SqlCommand(sql, connection))
            {
                command.CommandType = CommandType.Text;
                command.Parameters.Add("@PhoneNumber", SqlDbType.NVarChar, 50).Value = (phoneNumber ?? string.Empty).Trim();
                var excludeParameter = command.Parameters.Add("@ExcludeId", SqlDbType.Int);
                excludeParameter.Value = excludeId.HasValue ? (object)excludeId.Value : DBNull.Value;

                connection.Open();
                int count = Convert.ToInt32(command.ExecuteScalar());
                return count > 0;
            }
        }

        private static void AddContactParameters(SqlCommand command, Contact contact)
        {
            command.Parameters.Add("@Name", SqlDbType.NVarChar, 255).Value = (contact.Name ?? string.Empty).Trim();
            command.Parameters.Add("@PhoneNumber", SqlDbType.NVarChar, 50).Value = (contact.PhoneNumber ?? string.Empty).Trim();

            var emailParameter = command.Parameters.Add("@Email", SqlDbType.NVarChar, 255);
            emailParameter.Value = string.IsNullOrWhiteSpace(contact.Email)
                ? (object)DBNull.Value
                : contact.Email.Trim();

            var addressParameter = command.Parameters.Add("@Address", SqlDbType.NVarChar, -1);
            addressParameter.Value = string.IsNullOrWhiteSpace(contact.Address)
                ? (object)DBNull.Value
                : contact.Address.Trim();
        }

        private static Contact MapContact(IDataRecord record)
        {
            return new Contact
            {
                Id = Convert.ToInt32(record["Id"]),
                Name = record["Name"] == DBNull.Value ? string.Empty : Convert.ToString(record["Name"]),
                PhoneNumber = record["PhoneNumber"] == DBNull.Value ? string.Empty : Convert.ToString(record["PhoneNumber"]),
                Email = record["Email"] == DBNull.Value ? null : Convert.ToString(record["Email"]),
                Address = record["Address"] == DBNull.Value ? null : Convert.ToString(record["Address"]),
                CreatedAt = record["CreatedAt"] == DBNull.Value ? DateTime.MinValue : Convert.ToDateTime(record["CreatedAt"])
            };
        }
    }
}
