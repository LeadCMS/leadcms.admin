import { useEffect, useState } from "react";
import { useRequestContext } from "@providers/request-provider";
import { renderWithProviders, screen, waitFor } from "./test-utils";
import { reply, takeUnmockedCalls } from "./mock-api";

function Probe() {
  const { client } = useRequestContext();
  const [result, setResult] = useState("pending");

  useEffect(() => {
    client.api
      .contactsTagsList()
      .then((response) => setResult(`ok:${JSON.stringify(response.data)}`))
      .catch((e) => setResult(`error:${e.status}:${e.message}`));
  }, [client]);

  return <div data-testid="result">{result}</div>;
}

const result = () => screen.getByTestId("result");

test("passes a successful response through the real client", async () => {
  renderWithProviders(<Probe />, { api: { "GET /api/contacts/tags": ["vip"] } });

  await waitFor(() => expect(result()).toHaveTextContent('ok:["vip"]'));
});

test("normalises an API error response into { status, message }", async () => {
  renderWithProviders(<Probe />, {
    api: { "GET /api/contacts/tags": reply(500, { title: "Boom" }) },
  });

  await waitFor(() => expect(result()).toHaveTextContent("error:500:Boom"));
});

test("answers an unmocked call with HTTP 599 and records it for the afterEach check", async () => {
  renderWithProviders(<Probe />);

  await waitFor(() =>
    expect(result()).toHaveTextContent("error:599:Unmocked API call: GET /api/contacts/tags")
  );
  // Taking the list also clears it, so tests/setup.ts does not fail this test.
  expect(takeUnmockedCalls()).toEqual(["GET /api/contacts/tags"]);
});
