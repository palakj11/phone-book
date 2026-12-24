using System;
using System.Configuration;
using System.Data.SqlClient;
using System.Net;
using System.Web.Mvc;
using PhonebookApp.Models;
using PhonebookApp.Repositories;

namespace PhonebookApp.Controllers
{
    public class ContactsController : Controller
    {
        private readonly IContactRepository _repository;
        private readonly int _defaultPageSize;

        public ContactsController()
            : this(new ContactRepository())
        {
        }

        public ContactsController(IContactRepository repository)
        {
            _repository = repository;

            int configuredPageSize;
            if (!int.TryParse(ConfigurationManager.AppSettings["DefaultPageSize"], out configuredPageSize) || configuredPageSize < 1)
            {
                configuredPageSize = 10;
            }

            _defaultPageSize = configuredPageSize;
        }

        // GET: /Contacts?page=1&pageSize=10&search=alice
        public ActionResult Index(string search, int page = 1, int pageSize = 0)
        {
            if (page < 1)
            {
                page = 1;
            }

            if (pageSize < 1)
            {
                pageSize = _defaultPageSize;
            }

            // Cap page size to keep requests reasonable.
            if (pageSize > 100)
            {
                pageSize = 100;
            }

            PagedResult<Contact> result = _repository.GetContactsPaged(page, pageSize, search);
            ViewBag.Search = search ?? string.Empty;
            return View(result);
        }

        // GET: /Contacts/Details/5
        public ActionResult Details(int? id)
        {
            if (!id.HasValue)
            {
                return new HttpStatusCodeResult(HttpStatusCode.BadRequest);
            }

            Contact contact = _repository.GetContactById(id.Value);
            if (contact == null)
            {
                return HttpNotFound();
            }

            return View(contact);
        }

        // GET: /Contacts/Create
        public ActionResult Create()
        {
            return View(new Contact());
        }

        // POST: /Contacts/Create
        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Create([Bind(Include = "Name,PhoneNumber,Email,Address")] Contact contact)
        {
            ValidateUniquePhoneNumber(contact);

            if (!ModelState.IsValid)
            {
                return View(contact);
            }

            try
            {
                _repository.InsertContact(contact);
                TempData["SuccessMessage"] = "Contact created successfully.";
                return RedirectToAction("Index");
            }
            catch (SqlException ex)
            {
                HandleSqlException(ex, contact);
                return View(contact);
            }
        }

        // GET: /Contacts/Edit/5
        public ActionResult Edit(int? id)
        {
            if (!id.HasValue)
            {
                return new HttpStatusCodeResult(HttpStatusCode.BadRequest);
            }

            Contact contact = _repository.GetContactById(id.Value);
            if (contact == null)
            {
                return HttpNotFound();
            }

            return View(contact);
        }

        // POST: /Contacts/Edit/5
        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Edit([Bind(Include = "Id,Name,PhoneNumber,Email,Address,CreatedAt")] Contact contact)
        {
            ValidateUniquePhoneNumber(contact);

            if (!ModelState.IsValid)
            {
                return View(contact);
            }

            try
            {
                _repository.UpdateContact(contact);
                TempData["SuccessMessage"] = "Contact updated successfully.";
                return RedirectToAction("Index");
            }
            catch (SqlException ex)
            {
                HandleSqlException(ex, contact);
                return View(contact);
            }
        }

        // GET: /Contacts/Delete/5
        public ActionResult Delete(int? id)
        {
            if (!id.HasValue)
            {
                return new HttpStatusCodeResult(HttpStatusCode.BadRequest);
            }

            Contact contact = _repository.GetContactById(id.Value);
            if (contact == null)
            {
                return HttpNotFound();
            }

            return View(contact);
        }

        // POST: /Contacts/Delete/5
        [HttpPost, ActionName("Delete")]
        [ValidateAntiForgeryToken]
        public ActionResult DeleteConfirmed(int id)
        {
            try
            {
                _repository.DeleteContact(id);

                if (IsAjaxRequest())
                {
                    return Json(new { success = true, message = "Contact deleted." });
                }

                TempData["SuccessMessage"] = "Contact deleted.";
                return RedirectToAction("Index");
            }
            catch (Exception)
            {
                if (IsAjaxRequest())
                {
                    Response.StatusCode = (int)HttpStatusCode.InternalServerError;
                    return Json(new { success = false, message = "Unable to delete the contact. Please try again." });
                }

                TempData["ErrorMessage"] = "Unable to delete the contact. Please try again.";
                return RedirectToAction("Index");
            }
        }

        // GET: /Contacts/IsPhoneNumberAvailable?phoneNumber=...&id=...
        // Used by jQuery unobtrusive remote validation for inline unique checks.
        [HttpGet]
        [OutputCache(Location = System.Web.UI.OutputCacheLocation.None, NoStore = true)]
        public JsonResult IsPhoneNumberAvailable(string phoneNumber, int? id)
        {
            if (string.IsNullOrWhiteSpace(phoneNumber))
            {
                return Json(true, JsonRequestBehavior.AllowGet);
            }

            bool exists = _repository.PhoneNumberExists(phoneNumber, id);
            if (exists)
            {
                return Json("This phone number is already in use.", JsonRequestBehavior.AllowGet);
            }

            return Json(true, JsonRequestBehavior.AllowGet);
        }

        private void ValidateUniquePhoneNumber(Contact contact)
        {
            if (contact == null || string.IsNullOrWhiteSpace(contact.PhoneNumber))
            {
                return;
            }

            int? excludeId = contact.Id > 0 ? (int?)contact.Id : null;
            if (_repository.PhoneNumberExists(contact.PhoneNumber, excludeId))
            {
                ModelState.AddModelError("PhoneNumber", "A contact with this phone number already exists.");
            }
        }

        private void HandleSqlException(SqlException ex, Contact contact)
        {
            // 2627 = PK/unique constraint violation, 2601 = unique index violation.
            if (ex.Number == 2627 || ex.Number == 2601)
            {
                ModelState.AddModelError("PhoneNumber", "A contact with this phone number already exists.");
                return;
            }

            ModelState.AddModelError(string.Empty, "A database error occurred while saving the contact. Please try again.");
        }

        private bool IsAjaxRequest()
        {
            return Request != null && Request.Headers["X-Requested-With"] == "XMLHttpRequest";
        }
    }
}
