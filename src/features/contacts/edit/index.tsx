import { useEffect, useState } from "react";
import { ContactDetailsDto, ContactUpdateDto } from "lib/network/swagger-client";
import { editFormRoute } from "lib/router";
import { useNotificationsService } from "@hooks";
import { showApiError } from "@utils/api-error-parser";
import { useRequestContext } from "providers/request-provider";
import { useRouteParams } from "typesafe-routes";
import { ContactForm } from "../form";

export const ContactEdit = () => {
  const { client } = useRequestContext();
  const { notificationsService } = useNotificationsService();

  const { id } = useRouteParams(editFormRoute);

  const [contact, setContact] = useState<ContactDetailsDto>({
    firstName: "",
    email: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await client.api.contactsDetail(id);
        setContact(data);
      } catch (error) {
        showApiError(error, notificationsService, undefined, "Could not retrieve contact details.");
      }
    })();
  }, [client]);

  const handleSave = async (newContact: ContactDetailsDto) => {
    const updateDto: ContactUpdateDto = {
      ...newContact,
    };
    await client.api.contactsPartialUpdate(id, updateDto);
  };

  const handleDelete = async (contactId: number) => {
    await client.api.contactsDelete(contactId);
  };

  return (
    <ContactForm
      contact={contact}
      handleSave={handleSave}
      handleDelete={handleDelete}
      isEdit={true}
    />
  );
};
